#!/usr/bin/env bun
/**
 * Shared helpers for the package registry declared in packages/frameworks.json.
 *
 * Every script that builds, validates, packs or releases packages must read the
 * registry instead of hard-coding npm names or directories. This is what lets
 * a framework that requires a special prefix/suffix (for example an `ng-`
 * style package name) be honoured without touching the CI workflows.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
export const packagesRoot = join(repoRoot, 'packages');
export const registryPath = join(packagesRoot, 'frameworks.json');

export function readRegistry() {
  return JSON.parse(readFileSync(registryPath, 'utf8'));
}

/**
 * Resolve the npm name for a registry entry.
 *
 * Precedence:
 *   1. `name` - absolute override, used when an ecosystem mandates a
 *      particular package name/prefix that does not follow our template.
 *   2. `{scope}/{prefix}{framework}{suffix}` - the default template.
 */
export function resolvePackageName(entry, registry) {
  if (entry.name) return entry.name;

  const scope = registry.scope;
  const prefix = entry.prefix ?? registry.defaults?.prefix ?? '';
  const suffix = entry.suffix ?? registry.defaults?.suffix ?? '-components';

  return `${scope}/${prefix}${entry.framework}${suffix}`;
}

export function loadPackages() {
  const registry = readRegistry();

  return registry.packages.map(entry => {
    const relDir = join('packages', entry.dir);
    const absDir = join(repoRoot, relDir);

    return {
      framework: entry.framework,
      role: entry.role,
      name: resolvePackageName(entry, registry),
      relDir: relDir.split('\\').join('/'),
      dir: absDir,
      packageJsonPath: join(absDir, 'package.json'),
      entry,
      registry,
    };
  });
}

export function readPackageJson(pkgOrPath) {
  const path = typeof pkgOrPath === 'string' ? pkgOrPath : pkgOrPath.packageJsonPath;
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function packageExists(pkg) {
  return existsSync(pkg.packageJsonPath);
}

export function corePackage(packages = loadPackages()) {
  return packages.find(pkg => pkg.role === 'core');
}

export function wrapperPackages(packages = loadPackages()) {
  return packages.filter(pkg => pkg.role === 'wrapper');
}

/**
 * The directory npm will pack/publish from. Changesets supports
 * `publishConfig.directory`, which ng-packagr-built Angular libraries need.
 */
export function publishDirectory(pkg, packageJson) {
  const config = packageJson ?? readPackageJson(pkg);
  return config.publishConfig?.directory ? join(pkg.dir, config.publishConfig.directory) : pkg.dir;
}

export function toRepoPath(absolutePath) {
  return relative(repoRoot, absolutePath).split('\\').join('/');
}
