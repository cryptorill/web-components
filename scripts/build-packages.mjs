#!/usr/bin/env bun
/**
 * Build every published package in dependency order.
 *
 * The Stencil core build also regenerates the React, Angular and Vue proxies,
 * so the core must always be built first. Pass `--wrappers-only` to skip it
 * when the core dist is already up to date.
 */
import { spawnSync } from 'node:child_process';
import { loadPackages } from './packages.mjs';

const wrappersOnly = process.argv.includes('--wrappers-only');
const packages = loadPackages().filter(pkg => (wrappersOnly ? pkg.role === 'wrapper' : true));

if (packages.length === 0) {
  console.error('No packages matched the build selection.');
  process.exit(1);
}

for (const pkg of packages) {
  console.log(`\n▶ Building ${pkg.name} (${pkg.relDir})`);

  const result = spawnSync('bun', ['run', '--cwd', pkg.relDir, 'build'], {
    cwd: process.cwd(),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    console.error(`Failed to start build for ${pkg.name}:`, result.error);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`\n✖ ${pkg.name} failed to build (exit code ${result.status}).`);
    process.exit(result.status ?? 1);
  }
}

console.log(`\n✅ Built ${packages.length} package(s): ${packages.map(pkg => pkg.name).join(', ')}`);
