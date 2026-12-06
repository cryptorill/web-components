#!/usr/bin/env bun
/**
 * Verify that every package produces a publishable tarball.
 *
 * `npm pack --dry-run --ignore-scripts` is used so this never publishes and
 * never re-runs builds. Entry points declared by the publishable package.json
 * must exist before the tarball is created.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadPackages, publishDirectory, readPackageJson, toRepoPath } from './packages.mjs';

const packages = loadPackages();
let failures = 0;

for (const pkg of packages) {
  console.log(`\n▶ Inspecting ${pkg.name}`);

  const manifest = readPackageJson(pkg);
  const publishDir = publishDirectory(pkg, manifest);
  const publishManifestPath = join(publishDir, 'package.json');

  if (!existsSync(publishManifestPath)) {
    console.error(`  ✖ ${toRepoPath(publishManifestPath)} is missing. Build the package first.`);
    failures += 1;
    continue;
  }

  const publishManifest = JSON.parse(readFileSync(publishManifestPath, 'utf8'));

  if (publishManifest.name !== pkg.name) {
    console.error(`  ✖ publish manifest name is "${publishManifest.name}", expected "${pkg.name}".`);
    failures += 1;
    continue;
  }

  if (publishManifest.version !== manifest.version) {
    console.error(`  ✖ publish manifest version (${publishManifest.version}) differs from source (${manifest.version}).`);
    failures += 1;
    continue;
  }

  const entryFields = ['main', 'module', 'types', 'typings'].filter(field => publishManifest[field]);
  let missingEntry = false;

  for (const field of entryFields) {
    const entryPath = join(publishDir, publishManifest[field]);
    if (!existsSync(entryPath)) {
      console.error(`  ✖ ${field} entry is missing: ${publishManifest[field]}`);
      missingEntry = true;
    }
  }

  if (missingEntry) {
    failures += 1;
    continue;
  }

  console.log(`  packing from ${toRepoPath(publishDir)}`);

  const result = spawnSync('npm', ['pack', '--dry-run', '--ignore-scripts', '--json'], {
    cwd: publishDir,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    console.error(`  ✖ failed to run npm pack: ${result.error.message}`);
    failures += 1;
    continue;
  }

  if (result.status !== 0) {
    console.error(`  ✖ npm pack failed (exit code ${result.status}).`);
    if (result.stderr) console.error(result.stderr.trim());
    failures += 1;
    continue;
  }

  let report;
  try {
    report = JSON.parse(result.stdout)[0];
  } catch {
    console.error('  ✖ could not parse npm pack JSON output.');
    failures += 1;
    continue;
  }

  const files = report?.files ?? [];
  if (files.length === 0) {
    console.error('  ✖ tarball contains no files.');
    failures += 1;
    continue;
  }

  const sizeKb = Math.round((report.unpackedSize ?? 0) / 1024);
  console.log(`  ✅ ${publishManifest.name}@${publishManifest.version} — ${files.length} files, ${sizeKb} kB unpacked`);
}

if (failures > 0) {
  console.error(`\n❌ ${failures} package(s) failed the pack check.\n`);
  process.exit(1);
}

console.log(`\n✅ All ${packages.length} package tarballs look publishable.`);
