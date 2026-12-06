#!/usr/bin/env bun
/**
 * Deterministic SemVer bumping for every package published from this repo.
 *
 * The package list and npm names come from packages/frameworks.json, so
 * framework-specific naming rules never live in this script or in CI.
 *
 * Rules:
 *   1. The public API surface diff decides the bump: removing a component tag,
 *      prop, event, method, CSS custom property, export or entry point is `major`;
 *      adding one is `minor`.
 *   2. When CHANGESET_AI_API_KEY is set, an LLM classifies the same diff and may
 *      raise the bump, never lower it.
 *   3. `!` in the header or a `BREAKING CHANGE:` footer forces `major`.
 *   4. Conventional Commits are only a fallback when the diff yields no signal.
 *   5. If nothing implies a release but published source changed, fall back to `patch`.
 *   6. A changeset is generated only when an existing one does not already cover
 *      the required bump for every affected package.
 *   7. A core source change affects all wrappers, because building the core
 *      regenerates the framework proxies.
 *   8. A package that does not exist on the base branch is brand new and does not
 *      need a changeset for its first publish.
 *
 * Usage:
 *   bun scripts/auto-changeset.mjs --validate-title   # validate PR title only
 *   bun scripts/auto-changeset.mjs --write            # create a changeset if needed
 *   bun scripts/auto-changeset.mjs --check            # fail if a changeset is missing
 *
 * Environment (all optional, set by CI):
 *   PR_TITLE, PR_LABELS, BASE_SHA, HEAD_SHA, IS_FORK, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY
 *   CHANGESET_AI_API_KEY, CHANGESET_AI_BASE_URL, CHANGESET_AI_MODEL, CHANGESET_AI_TIMEOUT_MS
 */

import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPackages, repoRoot } from './packages.mjs';

const CHANGESET_DIR = join(repoRoot, '.changeset');
const PACKAGES = loadPackages();
const CORE = PACKAGES.find(pkg => pkg.role === 'core');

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
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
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

function normalizePath(file) {
  return file.split('\\').join('/');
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
  const bump = isBreaking ? 'major' : (TYPE_BUMPS[type] ?? 'none');

  return { header, type, bump, breaking: isBreaking };
}

function mergeBaseSha() {
  const base = process.env.BASE_SHA;
  const head = process.env.HEAD_SHA || 'HEAD';
  if (!base) return null;

  try {
    return git(['merge-base', base, head]);
  } catch {
    return null;
  }
}

function commitRange() {
  const mergeBase = mergeBaseSha();
  if (!mergeBase) return null;

  return `${mergeBase}..${process.env.HEAD_SHA || 'HEAD'}`;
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

function changedFiles() {
  const range = commitRange();
  if (!range) return [];

  return git(['diff', '--name-only', range]).split('\n').map(normalizePath).filter(Boolean);
}

function packageForFile(file) {
  return PACKAGES.find(pkg => file === pkg.relDir || file.startsWith(`${pkg.relDir}/`)) ?? null;
}

function isNewPackage(pkg) {
  const base = process.env.BASE_SHA;
  if (!base) return false;

  try {
    execFileSync('git', ['cat-file', '-e', `${base}:${pkg.relDir}/package.json`], { stdio: 'ignore' });
    return false;
  } catch {
    return true;
  }
}

/**
 * Map changed files to the packages that need a release.
 *
 * - A core change regenerates wrappers, so it affects every package.
 * - Shared root files (workspace manifest, lockfile, base tsconfig) also affect
 *   every package.
 * - Generated wrapper sources are ignored: the core source that produces them
 *   is the thing that actually changed.
 */
function affectedPackages(files) {
  const affected = new Set();
  const sharedRootFiles = new Set(['package.json', 'bun.lock', 'tsconfig.base.json']);
  const ignoredPrefixes = ['.github/', '.changeset/', 'docs/', 'scripts/', '.agents/', '.husky/'];

  for (const file of files) {
    if (ignoredPrefixes.some(prefix => file.startsWith(prefix))) continue;

    if (sharedRootFiles.has(file)) {
      for (const pkg of PACKAGES) affected.add(pkg);
      continue;
    }

    const pkg = packageForFile(file);
    if (!pkg) continue;

    if (pkg.role === 'core') {
      for (const item of PACKAGES) affected.add(item);
    } else {
      affected.add(pkg);
    }
  }

  return [...affected].filter(pkg => !isNewPackage(pkg));
}

function publishedSourceChanged(pkg, files) {
  const prefix = `${pkg.relDir}/`;

  return files.some(file => {
    if (!file.startsWith(prefix)) return false;

    const relative = file.slice(prefix.length);
    if (/\.(spec|test|e2e)\.tsx?$/.test(relative)) return false;

    if (pkg.role === 'core') {
      return relative.startsWith('src/') || relative === 'stencil.config.ts' || relative === 'package.json';
    }

    if (relative.startsWith('src/components/stencil-generated/')) return false;
    if (isAngularGeneratedFile(relative)) return false;

    return relative.startsWith('src/') || relative === 'package.json' || relative === 'tsconfig.json' || relative === 'tsconfig.lib.json' || relative === 'ng-package.json';
  });
}

function isAngularGeneratedFile(relative) {
  return relative === 'src/lib/proxies.ts' || relative === 'src/lib/directives.ts' || relative.startsWith('src/lib/angular-component-lib/');
}

// ---------------------------------------------------------------------------
// Public API surface analysis
// ---------------------------------------------------------------------------

const SURFACE_PATTERNS = {
  'component tag': /tag:\s*['"]([\w-]+)['"]/g,
  'prop': /@Prop\([^)]*\)\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)/g,
  'event': /@Event\([^)]*\)\s*([A-Za-z_$][\w$]*)/g,
  'event name': /eventName:\s*['"]([\w:.-]+)['"]/g,
  'method': /@Method\(\)\s*(?:async\s+)?([A-Za-z_$][\w$]*)/g,
  'CSS custom property': /(--cryptorill-[\w-]+)\s*:/g,
};

const PACKAGE_ENTRY_KEYS = ['main', 'module', 'types', 'collection', 'collection:main', 'unpkg', 'jsdelivr'];

function collectMatches(pattern, text) {
  const found = new Set();
  if (!text) return found;

  for (const match of text.matchAll(pattern)) {
    const value = match[1]?.trim();
    if (value) found.add(value);
  }

  return found;
}

function collectExports(text) {
  const found = new Set();
  if (!text) return found;

  for (const match of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const entry of match[1].split(',')) {
      const cleaned = entry.trim().replace(/^type\s+/, '');
      if (!cleaned) continue;

      const publicName = cleaned
        .split(/\s+as\s+/)
        .pop()
        ?.trim();
      if (publicName) found.add(publicName);
    }
  }

  return found;
}

function collectPackageSurface(text) {
  const found = new Set();
  if (!text.trim()) return found;

  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch {
    return found;
  }

  if (manifest.exports && typeof manifest.exports === 'object') {
    for (const key of Object.keys(manifest.exports)) found.add(`exports ${key}`);
  }

  for (const key of PACKAGE_ENTRY_KEYS) {
    if (typeof manifest[key] === 'string') found.add(`${key} -> ${manifest[key]}`);
  }

  return found;
}

function surfaceOf(file, text) {
  const surface = new Map();

  for (const [label, pattern] of Object.entries(SURFACE_PATTERNS)) {
    surface.set(label, collectMatches(pattern, text));
  }

  if (file.endsWith('/index.ts')) surface.set('export', collectExports(text));
  if (file.endsWith('/package.json')) surface.set('package entry point', collectPackageSurface(text));

  return surface;
}

/**
 * Files whose text describes the published API of the core package.
 * Wrapper sources are generated from the core, so they are not analysed.
 */
function isSurfaceFile(file) {
  if (file === `${CORE.relDir}/package.json`) return true;
  if (!file.startsWith(`${CORE.relDir}/src/`)) return false;
  if (/\.(spec|test|e2e)\.tsx?$/.test(file)) return false;
  if (file.endsWith('/readme.md')) return false;
  if (file.endsWith('components.d.ts')) return false;
  if (file.endsWith('.json')) return false;

  return true;
}

function readAt(ref, file) {
  try {
    return execFileSync('git', ['show', `${ref}:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return '';
  }
}

/**
 * Compare the public surface at the merge base with the head commit.
 * A removed identifier is breaking; an added identifier is a feature.
 */
function analyseSurface(files) {
  const base = mergeBaseSha();
  const head = process.env.HEAD_SHA || 'HEAD';
  const breaking = [];
  const features = [];

  if (!base) return { bump: 'none', breaking, features };

  for (const file of files) {
    if (!isSurfaceFile(file)) continue;

    const before = surfaceOf(file, readAt(base, file));
    const after = surfaceOf(file, readAt(head, file));

    for (const [label, identifiers] of before) {
      const next = after.get(label) ?? new Set();
      for (const identifier of identifiers) {
        if (!next.has(identifier)) breaking.push(`${label} removed: \`${identifier}\` (${file})`);
      }
    }

    for (const [label, identifiers] of after) {
      const previous = before.get(label) ?? new Set();
      for (const identifier of identifiers) {
        if (!previous.has(identifier)) features.push(`${label} added: \`${identifier}\` (${file})`);
      }
    }
  }

  const bump = breaking.length > 0 ? 'major' : features.length > 0 ? 'minor' : 'none';
  return { bump, breaking, features };
}

// ---------------------------------------------------------------------------
// Optional AI classification
// ---------------------------------------------------------------------------

const AI_SYSTEM_PROMPT = `You classify a change to a published npm package that follows Semantic Versioning.
Choose the version bump required by the change alone.

major: breaking change to the public API - removing or renaming a component tag, attribute/property, event name or payload, CSS custom property, exported symbol or entry point, or any change that can break existing consumers.
minor: backwards-compatible addition - a new component, an optional attribute/property, an event, an exported symbol, an entry point, or new opt-in behavior.
patch: backwards-compatible fix, performance improvement, internal refactor, dependency update or documentation change that keeps the public contract.

Reply with JSON only, no prose and no code fences:
{"bump":"major|minor|patch","summary":"one or two sentences written for consumers, suitable as changelog text","reason":"short justification of the bump"}`;

function aiSettings() {
  const apiKey = process.env.CHANGESET_AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  return {
    apiKey,
    baseUrl: (process.env.CHANGESET_AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    model: process.env.CHANGESET_AI_MODEL || 'gpt-4o-mini',
    timeoutMs: Number(process.env.CHANGESET_AI_TIMEOUT_MS || 60000),
  };
}

function buildAiContext({ files, commits, title, surface }) {
  const base = mergeBaseSha();
  const head = process.env.HEAD_SHA || 'HEAD';
  const surfaceFiles = files.filter(isSurfaceFile).slice(0, 200);

  let diff = '';
  if (base && surfaceFiles.length > 0) {
    try {
      diff = execFileSync('git', ['diff', '--unified=2', base, head, '--', ...surfaceFiles], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
      });
    } catch {
      diff = '';
    }
  }

  const limit = 60000;
  if (diff.length > limit) diff = `${diff.slice(0, limit)}\n... [diff truncated]`;

  const signals = [...surface.breaking, ...surface.features].slice(0, 30).map(signal => `- ${signal}`);

  return [
    `Pull request title: ${title || '(none)'}`,
    'Commits:',
    commits.map(commit => `- ${commit.header}`).join('\n') || '- (none)',
    'Changed files:',
    files
      .slice(0, 200)
      .map(file => `- ${file}`)
      .join('\n') || '- (none)',
    'Detected public API signals:',
    signals.join('\n') || '- (none)',
    'Diff:',
    diff || '(no textual diff available)',
  ].join('\n\n');
}

function parseAiVerdict(content) {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  const json = start >= 0 && end > start ? content.slice(start, end + 1) : content;
  const parsed = JSON.parse(json);

  if (!['major', 'minor', 'patch'].includes(parsed.bump)) {
    throw new Error(`model returned an invalid bump: ${String(parsed.bump)}`);
  }

  return {
    bump: parsed.bump,
    summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
    reason: typeof parsed.reason === 'string' ? parsed.reason.trim() : '',
  };
}

async function requestAiVerdict(settings, context, jsonMode) {
  const body = {
    model: settings.model,
    temperature: 0,
    messages: [
      { role: 'system', content: AI_SYSTEM_PROMPT },
      { role: 'user', content: `Packages: ${PACKAGES.map(pkg => pkg.name).join(', ')}\n\n${context}` },
    ],
  };
  if (jsonMode) body.response_format = { type: 'json_object' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), settings.timeoutMs);

  try {
    const response = await fetch(`${settings.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status}: ${detail.slice(0, 300)}`);
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) throw new Error('empty completion');

    return parseAiVerdict(content);
  } finally {
    clearTimeout(timer);
  }
}

async function classifyWithAi(input) {
  const settings = aiSettings();
  if (!settings) {
    console.log('No CHANGESET_AI_API_KEY set; using deterministic classification only.');
    return null;
  }

  const context = buildAiContext(input);

  for (const jsonMode of [true, false]) {
    try {
      const verdict = await requestAiVerdict(settings, context, jsonMode);
      console.log(`AI classifier: ${verdict.bump}${verdict.reason ? ` (${verdict.reason})` : ''}`);
      return verdict;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(
        jsonMode ? `AI classifier request failed, retrying without JSON mode: ${message}` : `AI classifier unavailable, falling back to deterministic classification: ${message}`,
      );
    }
  }

  return null;
}

function readChangesetBumps() {
  if (!existsSync(CHANGESET_DIR)) return [];

  return readdirSync(CHANGESET_DIR)
    .filter(file => file.endsWith('.md') && file.toLowerCase() !== 'readme.md')
    .map(file => {
      const text = readFileSync(join(CHANGESET_DIR, file), 'utf8');
      const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const bumps = new Map();
      if (!frontmatter) return { file, bumps };

      for (const line of frontmatter[1].split(/\r?\n/)) {
        const entry = line.match(/^\s*["']?([^"':]+)["']?\s*:\s*(major|minor|patch)\s*$/i);
        if (!entry) continue;

        const name = entry[1].trim();
        const bump = entry[2].toLowerCase();
        if (name === '*') {
          for (const pkg of PACKAGES) bumps.set(pkg.name, maxBump(bumps.get(pkg.name) ?? 'none', bump));
        } else {
          bumps.set(name, maxBump(bumps.get(name) ?? 'none', bump));
        }
      }

      return { file, bumps };
    });
}

function changesetBump(entry) {
  return [...entry.bumps.values()].reduce((acc, bump) => maxBump(acc, bump), 'none');
}

function writeChangeset(bump, packages, commits, title, aiSummary) {
  mkdirSync(CHANGESET_DIR, { recursive: true });

  const id = Date.now().toString(36);
  const file = join(CHANGESET_DIR, `auto-${id}.md`);
  const bullets = commits.filter(commit => commit.bump !== 'none').map(commit => `- ${commit.header}`);
  const summary = aiSummary || (HEADER_RE.test(title) ? title : `Automated ${bump} release`);
  const frontmatter = packages.map(pkg => `"${pkg.name}": ${bump}`);

  const content = ['---', ...frontmatter, '---', '', summary, '', ...bullets, ''].join('\n');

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

async function main() {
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
    setOutput('packages', '');
    console.log('No version bump required (release PR or skip-changeset label).');
    return;
  }

  const files = changedFiles();
  const commits = collectCommits();
  const surface = analyseSurface(files);
  const ai = await classifyWithAi({ files, commits, title, surface });

  const conventional = commits.reduce((acc, commit) => maxBump(acc, commit.bump), 'none');
  const explicitBreaking = commits.some(commit => commit.breaking);

  // The diff decides the bump. The AI classifier may raise it, and an explicit
  // breaking marker always wins. Conventional Commits are only a fallback for
  // changes the surface scan cannot see (for example runtime behavior).
  let bump = maxBump(surface.bump, ai?.bump ?? 'none');
  let reason = 'none';

  if (bump !== 'none') {
    reason = ai && BUMP_ORDER[ai.bump] > BUMP_ORDER[surface.bump] ? 'AI classification' : 'public API surface analysis';
  }

  if (explicitBreaking) {
    bump = 'major';
    reason = 'explicit breaking change marker';
  } else if (bump === 'none' && conventional !== 'none') {
    bump = conventional;
    reason = 'conventional commits (fallback)';
  }

  const affected = affectedPackages(files);

  if (bump === 'none') {
    const changed = affected.filter(pkg => publishedSourceChanged(pkg, files));
    if (changed.length > 0) {
      bump = 'patch';
      reason = 'published source changed without a release-worthy signal (fallback)';
    }
  }

  setOutput('bump', bump);

  if (bump === 'none') {
    setOutput('created', 'false');
    setOutput('packages', '');
    console.log('No version bump required.');
    summarize(['### Version bump', '', 'No release required.']);
    return;
  }

  // Every package in this repository is part of one Changesets fixed group, so a
  // release always covers the whole group. Brand-new packages are excluded: they
  // are published for the first time by `changeset publish` without a bump.
  const releasePackages = PACKAGES.filter(pkg => !isNewPackage(pkg));

  if (releasePackages.length === 0) {
    setOutput('created', 'false');
    setOutput('packages', '');
    console.log('No version bump required (all affected packages are new).');
    summarize(['### Version bump', '', 'No release required for brand-new packages.']);
    return;
  }

  const existing = readChangesetBumps();
  const covered = existing.some(entry => BUMP_ORDER[changesetBump(entry)] >= BUMP_ORDER[bump]);

  setOutput('packages', releasePackages.map(pkg => pkg.name).join(','));

  if (covered) {
    setOutput('created', 'false');
    console.log(`Existing changeset already covers the required ${bump} bump.`);
    summarize(['### Version bump', '', `Required: **${bump}** — already covered by a changeset.`]);
    return;
  }

  if (mode === 'check') {
    fail(`A ${bump} changeset is required (${reason}) for ${releasePackages.map(pkg => pkg.name).join(', ')} ` + `but none was found in .changeset/.`);
  }

  if (isFork) {
    fail(`A ${bump} changeset is required (${reason}). Pull requests from forks cannot be ` + 'auto-committed; run "bun run changeset" and commit the generated file.');
  }

  const file = writeChangeset(bump, releasePackages, commits, title, ai?.summary);
  setOutput('created', 'true');
  setOutput('file', file);
  console.log(`Created ${file} with a ${bump} bump (${reason}) for ${releasePackages.map(pkg => pkg.name).join(', ')}.`);

  const signals = [...surface.breaking, ...surface.features].slice(0, 10);
  summarize([
    '### Version bump',
    '',
    `Required: **${bump}** (${reason}).`,
    '',
    ...releasePackages.map(pkg => `- \`${pkg.name}\``),
    ...(signals.length > 0 ? ['', 'Detected signals:', ...signals.map(signal => `- ${signal}`)] : []),
    '',
    `Generated \`${file}\`.`,
  ]);
}

await main();
