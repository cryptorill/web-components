#!/usr/bin/env bun
/**
 * ng-packagr copies `publishConfig` into the generated dist/package.json.
 * `publishConfig.directory` is only needed on the source manifest (Changesets
 * reads it to decide which directory to publish); leaving it on the publishable
 * manifest would make tools that support it look for `dist/dist`.
 *
 * This script is the post-build step for packages/angular-components.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'angular-components');
const manifestPath = join(packageDir, 'dist', 'package.json');

if (!existsSync(manifestPath)) {
  console.error(`✖ ${manifestPath} is missing. Run ng-packagr first.`);
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

if (manifest.publishConfig?.directory) {
  delete manifest.publishConfig.directory;
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`✅ Removed publishConfig.directory from ${manifest.name}@${manifest.version} publish manifest.`);
} else {
  console.log(`✅ ${manifest.name}@${manifest.version} publish manifest already clean.`);
}
