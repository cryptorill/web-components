#!/usr/bin/env node
/**
 * Deterministic SemVer bumping for @cryptorill/web-components.
 *
 * No AI and no heuristics beyond the rules below:
 *   1. Conventional Commits decide the bump (see TYPE_BUMPS).
 *   2. `!` in the header or a `BREAKING CHANGE:` footer forces `major`.
 *   3. The highest bump across every commit in the pull request wins.
 *   4. If no commit implies a release but published source changed, fall back to `patch`.
 *   5. A changeset is generated only when none with an equal or higher bump exists.
 *
 * The generated changeset is consumed by the existing Changesets release
 * workflow (`.github/workflows/release.yml`), so `changeset version` and
 * `changeset publish` keep working unchanged.
 *
 * Usage:
 *   node scripts/auto-changeset.mjs --validate-title   # validate PR title only
 *   node scripts/auto-changeset.mjs --write            # create a changeset if needed
 *   node scripts/auto-changeset.mjs --check            # fail if a changeset is missing
 *
 * Environment (all optional, set by CI):
 *   PR_TITLE, PR_LABELS, BASE_SHA, HEAD_SHA, IS_FORK, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY
 */

import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACKAGE_NAME = '@cryptorill/web-components';
const CHANGESET_DIR = '.changeset';

const BUMP_ORDER = { none: 0, patch: 1, minor: 2, major: 3 };

/**
 * Conventional Commits type -> SemVer bump.
 * Mirrors the policy table in docs/releasing.md.
 */
const TYPE_BUMPS = {
  feat: 'minor',
  fix: 'patch',
  perf: 'patch',
  refactor: 'patch',
  revert: 'patch',
  docs: 'patch',
  build: 'patch',
  ci: 'none',
  chore: 'none',
  test: 'none',
  style: 'none',
};

const ALLOWED_TYPES = Object.keys(TYPE_BUMPS);
const HEADER_RE = /^(?<type>[a-z]+)(?:\((?<scope>[^)]+)\))?(?<breaking>!)?: (?<subject>\S.*)$/;
const BREAKING_FOOTER_RE = /^BREAKING[ -]CHANGE:\s*(?<note>.+)$/m;
const RELEASE_PR_RE = /^chore\(release\)/;

function fail(message) {
  console.error(`\n❌ ${message}\n`);
  process.exit(1);
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function maxBump(a, b) {
  return BUMP_ORDER[b] > BUMP_ORDER[a] ? b : a;
}

function setOutput(key, value) {
  const file = process.env.GITHUB_OUTPUT;
  if (!file) return;
  appendFileSync(file, `${key}=${value}\n`);
}

function summarize(lines) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (!file) return;
  appendFileSync(file, `${lines.join('\n')}\n`);
}

function parseCommit(message) {
  const [headerLine = '', ...rest] = message.split(/\r?\n/);
  const header = headerLine.trim();
  const body = rest.join('\n');
  const match = HEADER_RE.exec(header);

  if (!match) {
    return { header, type: null, bump: 'none', breaking: false };
  }

  const { type, breaking } = match.groups;
  const isBreaking = Boolean(breaking) || BREAKING_FOOTER_RE.test(body);
  const bump = isBreaking ? 'major' : TYPE_BUMPS[type] ?? 'none';

  return { header, type, bump, breaking: isBreaking };
}

function commitRange() {
  const base = process.env.BASE_SHA;
  const head = process.env.HEAD_SHA || 'HEAD';
  if (!base) return null;

  try {
    const mergeBase = git(['merge-base', base, head]);
    return `${mergeBase}..${head}`;
  } catch {
    return null;
  }
}

function collectCommits() {
  const range = commitRange();
  if (!range) return [];

  const raw = execFileSync('git', ['log', '--format=%B%x00', range], { encoding: 'utf8' });
  return raw
    .split('\0')
    .map(entry => entry.trim())
    .filter(Boolean)
    .map(parseCommit);
}

/**
 * Safety net: a pull request that touches published source but is labelled
 * with a non-releasing type (chore, ci, test, style) still needs a release.
 */
function publishedSourceChanged() {
  const range = commitRange();
  if (!range) return false;

  const files = git(['diff', '--name-only', range]).split('\n').filter(Boolean);
  return files.some(file => file.startsWith('src/') && !/\.(spec|test|e2e)\.tsx?$/.test(file));
}

function readChangesetBumps() {
  if (!existsSync(CHANGESET_DIR)) return [];

  return readdirSync(CHANGESET_DIR)
    .filter(file => file.endsWith('.md') && file.toLowerCase() !== 'readme.md')
    .map(file => {
      const text = readFileSync(join(CHANGESET_DIR, file), 'utf8');
      const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!frontmatter) return { file, bump: 'none' };

      let bump = 'none';
      for (const line of frontmatter[1].split(/\r?\n/)) {
        const entry = line.match(/^\s*["']?([^"':]+)["']?\s*:\s*(major|minor|patch)\s*$/i);
        if (!entry) continue;

        const pkg = entry[1].trim();
        if (pkg !== PACKAGE_NAME && pkg !== '*') continue;
        bump = maxBump(bump, entry[2].toLowerCase());
      }

      return { file, bump };
    });
}

function writeChangeset(bump, commits, title) {
  mkdirSync(CHANGESET_DIR, { recursive: true });

  const file = join(CHANGESET_DIR, `auto-${Date.now().toString(36)}.md`);
  const bullets = commits.filter(commit => commit.bump !== 'none').map(commit => `- ${commit.header}`);
  const summary = HEADER_RE.test(title) ? title : `Automated ${bump} release`;

  const content = ['---', `"${PACKAGE_NAME}": ${bump}`, '---', '', summary, '', ...bullets, ''].join('\n');

  writeFileSync(file, content, 'utf8');
  return file;
}

function validateTitle(title) {
  const match = HEADER_RE.exec(title);

  if (!match) {
    fail('Pull request title must follow Conventional Commits, for example ' + '"feat(price-ticker): add live ticker".\n' + `Received: ${JSON.stringify(title)}`);
  }

  const { type, subject } = match.groups;

  if (!ALLOWED_TYPES.includes(type)) {
    fail(`Unknown commit type "${type}". Allowed types: ${ALLOWED_TYPES.join(', ')}.`);
  }

  if (!subject || subject.trim().length < 3) {
    fail('Pull request title subject is too short.');
  }

  console.log(`✅ Title is a valid Conventional Commit (${type}).`);
}

function main() {
  const args = new Set(process.argv.slice(2));
  const title = (process.env.PR_TITLE || '').trim();

  if (args.has('--validate-title')) {
    validateTitle(title);
    return;
  }

  const mode = args.has('--check') ? 'check' : 'write';
  const labels = (process.env.PR_LABELS || '')
    .split(',')
    .map(label => label.trim())
    .filter(Boolean);
  const isFork = process.env.IS_FORK === 'true';

  if (labels.includes('skip-changeset') || RELEASE_PR_RE.test(title)) {
    setOutput('bump', 'none');
    setOutput('created', 'false');
    console.log('No version bump required (release PR or skip-changeset label).');
    return;
  }

  const commits = collectCommits();
  let bump = commits.reduce((acc, commit) => maxBump(acc, commit.bump), 'none');
  let reason = bump === 'none' ? 'no release-worthy commits' : 'conventional commits';

  if (bump === 'none' && publishedSourceChanged()) {
    bump = 'patch';
    reason = 'published source changed without a release-worthy commit (fallback)';
  }

  setOutput('bump', bump);

  if (bump === 'none') {
    setOutput('created', 'false');
    console.log('No version bump required.');
    summarize([`### Version bump`, '', 'No release required.']);
    return;
  }

  const existing = readChangesetBumps();
  const satisfied = existing.some(entry => BUMP_ORDER[entry.bump] >= BUMP_ORDER[bump]);

  if (satisfied) {
    setOutput('created', 'false');
    console.log(`Existing changeset already covers the required ${bump} bump.`);
    summarize([`### Version bump`, '', `Required: **${bump}** — already covered by a changeset.`]);
    return;
  }

  if (mode === 'check') {
    fail(`A ${bump} changeset is required (${reason}) but none was found in ${CHANGESET_DIR}/.`);
  }

  if (isFork) {
    fail(`A ${bump} changeset is required (${reason}). Pull requests from forks cannot be ` + 'auto-committed; run "bun run changeset" and commit the generated file.');
  }

  const file = writeChangeset(bump, commits, title);
  setOutput('created', 'true');
  setOutput('file', file);
  console.log(`Created ${file} with a ${bump} bump (${reason}).`);
  summarize([`### Version bump`, '', `Required: **${bump}** (${reason}). Generated \`${file}\`.`]);
}

main();
