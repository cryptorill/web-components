#!/usr/bin/env bun
/**
 * Validate that the package registry, the package manifests and the Stencil
 * output-target paths agree with each other.
 *
 * Run in CI before building so a broken package name or a missing workspace
 * dependency fails fast instead of producing a broken tarball.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { corePackage, loadPackages, readPackageJson, repoRoot, toRepoPath } from './packages.mjs';

const NPM_NAME_RE = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const REGISTRY = 'https://registry.npmjs.org/';

const errors = [];
const warnings = [];

function fail(message) {
  errors.push(message);
}

function warn(message) {
  warnings.push(message);
}

function includesFile(files, entry) {
  return Array.isArray(files) && files.some(file => file === entry || file === entry.replace(/\/$/, ''));
}

const packages = loadPackages();
const core = corePackage(packages);
const coreVersion = core && existsSync(core.packageJsonPath) ? readPackageJson(core).version : '';

if (!core) {
  fail('packages/frameworks.json must declare exactly one package with role "core".');
} else if (packages.filter(pkg => pkg.role === 'core').length > 1) {
  fail('packages/frameworks.json declares more than one core package.');
}

const names = new Set();
const dirs = new Set();
const frameworks = new Set();

for (const pkg of packages) {
  if (names.has(pkg.name)) fail(`Duplicate package name "${pkg.name}" in packages/frameworks.json.`);
  if (dirs.has(pkg.relDir)) fail(`Duplicate package directory "${pkg.relDir}" in packages/frameworks.json.`);
  if (frameworks.has(pkg.framework)) fail(`Duplicate framework key "${pkg.framework}" in packages/frameworks.json.`);
  names.add(pkg.name);
  dirs.add(pkg.relDir);
  frameworks.add(pkg.framework);

  if (!NPM_NAME_RE.test(pkg.name)) {
    fail(`${pkg.name}: "${pkg.name}" is not a valid npm package name.`);
  }

  if (pkg.registry?.scope && !pkg.name.startsWith(`${pkg.registry.scope}/`)) {
    warn(`${pkg.name}: package name is outside the ${pkg.registry.scope} scope. This is allowed only when the framework requires it.`);
  }

  if (!existsSync(pkg.packageJsonPath)) {
    fail(`${pkg.name}: missing ${toRepoPath(pkg.packageJsonPath)}.`);
    continue;
  }

  const manifest = readPackageJson(pkg);

  if (manifest.name !== pkg.name) {
    fail(`${pkg.name}: package.json name is "${manifest.name}" but the registry resolves to "${pkg.name}".`);
  }

  if (!SEMVER_RE.test(manifest.version ?? '')) {
    fail(`${pkg.name}: package.json version "${manifest.version}" is not a valid semantic version.`);
  }

  if (manifest.private) {
    fail(`${pkg.name}: published packages must not set "private": true.`);
  }

  if (manifest.publishConfig?.access !== 'public') {
    fail(`${pkg.name}: publishConfig.access must be "public".`);
  }

  if (manifest.publishConfig?.registry !== REGISTRY) {
    fail(`${pkg.name}: publishConfig.registry must be ${REGISTRY}.`);
  }

  if (pkg.role === 'wrapper') {
    if (!core) continue;

    const coreRange = manifest.dependencies?.[core.name];
    const coreMajor = String(coreVersion).split('.')[0];
    if (!coreRange) {
      fail(`${pkg.name}: dependencies must contain "${core.name}".`);
    } else if (String(coreRange).startsWith('workspace:')) {
      // The workspace protocol is not understood by npm consumers and is only
      // rewritten when Changesets runs a version bump. Brand-new packages can
      // be published without a bump, so require a real semver range instead.
      fail(`${pkg.name}: "${core.name}" must use a real semver range, not "${coreRange}".`);
    } else if (!String(coreRange).startsWith(`^${coreMajor}.`)) {
      fail(`${pkg.name}: "${core.name}" range "${coreRange}" does not match core major ${coreMajor}.`);
    }

    if (!manifest.peerDependencies || Object.keys(manifest.peerDependencies).length === 0) {
      fail(`${pkg.name}: framework wrappers must declare their framework as a peer dependency.`);
    }

    const publishDir = manifest.publishConfig?.directory;
    if (publishDir) {
      // ng-packagr style build: the publishable manifest lives in dist/.
      if (!manifest.scripts?.build?.includes('ng-packagr')) {
        fail(`${pkg.name}: uses publishConfig.directory but its build script does not run ng-packagr.`);
      }
      if (!existsSync(join(pkg.dir, 'ng-package.json'))) {
        fail(`${pkg.name}: missing ng-package.json for publishConfig.directory.`);
      }
    } else {
      if (!includesFile(manifest.files, 'dist/')) {
        fail(`${pkg.name}: files must include "dist/".`);
      }
      for (const field of ['main', 'module', 'types']) {
        if (!manifest[field]) fail(`${pkg.name}: package.json is missing "${field}".`);
      }
    }

    if (!manifest.scripts?.build) fail(`${pkg.name}: package.json is missing a build script.`);
    if (!existsSync(join(pkg.dir, 'tsconfig.json'))) fail(`${pkg.name}: missing tsconfig.json.`);
  }

  if (pkg.role === 'core') {
    if (!includesFile(manifest.files, 'dist/')) fail(`${pkg.name}: files must include "dist/".`);
    if (!includesFile(manifest.files, 'loader/')) fail(`${pkg.name}: files must include "loader/".`);
    if (!manifest.scripts?.build) fail(`${pkg.name}: package.json is missing a build script.`);
  }
}

// The Stencil build writes generated proxies directly into the wrapper package
// directories, so the output-target paths and the registry must not drift.
const stencilConfigPath = join(repoRoot, 'packages', 'web-components', 'stencil.config.ts');
if (existsSync(stencilConfigPath)) {
  const stencilConfig = readFileSync(stencilConfigPath, 'utf8');

  for (const pkg of packages.filter(item => item.role === 'wrapper')) {
    if (!stencilConfig.includes(`../${pkg.entry.dir}/`)) {
      fail(`packages/web-components/stencil.config.ts does not generate proxies into ${pkg.relDir}.`);
    }
  }
} else {
  fail('packages/web-components/stencil.config.ts is missing.');
}

for (const warning of warnings) {
  console.warn(`⚠️  ${warning}`);
}

if (errors.length > 0) {
  console.error('\n❌ Package validation failed:\n');
  for (const error of errors) console.error(`  - ${error}`);
  console.error('');
  process.exit(1);
}

console.log('✅ Package registry and manifests are consistent:');
for (const pkg of packages) {
  console.log(`   ${pkg.role.padEnd(8)} ${pkg.name} → ${pkg.relDir}`);
}
