# Releasing the CryptoRill component packages

This repository publishes four npm packages from one Changesets release:

| Package                          | Directory                     | Build output                  |
| -------------------------------- | ----------------------------- | ----------------------------- |
| `@cryptorill/web-components`     | `packages/web-components`     | `dist/` + `loader/` (Stencil) |
| `@cryptorill/react-components`   | `packages/react-components`   | `dist/` (`tsc`)               |
| `@cryptorill/angular-components` | `packages/angular-components` | `dist/` (`ng-packagr`)        |
| `@cryptorill/vue-components`     | `packages/vue-components`     | `dist/` (`tsc`)               |

The package list, npm names and directories live in
[`packages/frameworks.json`](../packages/frameworks.json). Nothing in CI hard-codes a
package name, so a framework that requires a specific prefix or suffix can be supported
by editing the registry.

## Package naming

By default a wrapper is named `@cryptorill/{framework}-components`. A registry entry may
override that in two ways:

```json
{
  "framework": "some-framework",
  "dir": "some-framework-components",
  "role": "wrapper",
  "prefix": "ng-",
  "suffix": "-components"
}
```

- `prefix` / `suffix` change the generated default name (for example
  `@cryptorill/ng-some-framework-components`).
- `name` is an absolute override and always wins. Use it when an ecosystem mandates a
  package name that does not follow the template.

`bun run packages:validate` checks that every `package.json` matches the resolved name,
that the workspace dependency on the core package is present, and that the Stencil output
targets write into the registered wrapper directories.

## Semantic versioning policy

All four packages follow [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).
They are kept in a Changesets **fixed group**, so a release always publishes all four at
the same version. This is intentional: the wrappers are generated from the core API, and a
single version number tells consumers which wrapper and core versions are compatible.

| Bump    | Use for                                                                                                                                                                                                                            |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `major` | Any breaking change to the public API: removing or renaming a component tag, attribute/property, event name or payload, CSS custom property, export path, or changing runtime behavior in a way that can break existing consumers. |
| `minor` | Backwards-compatible additions: a new component, a new optional attribute/property, a new event, a new export, or new opt-in behavior.                                                                                             |
| `patch` | Backwards-compatible fixes: bug fixes, performance improvements, documentation, internal refactoring, dependency updates that do not change the public contract.                                                                   |

Additional rules:

- A breaking change must never ship as a `minor` or `patch` release.
- Deprecate public API in a `minor` release first; remove it in the next `major` release.
- CSS custom properties are part of the public API. Renaming or removing a documented `--cryptorill-*` token is a breaking change.
- Generated type names, wrapper component names and export paths are part of the public API.
- Pre-release versions use Changesets pre mode, for example `2.0.0-next.0`; they are published under the `next` dist-tag and are not installed by default.
- `0.x` versions are not used for these packages. After `1.0.0` a breaking change means `2.0.0`.

## Automated bumping

The bump is decided in CI; nobody has to choose it. The `version-bump` job in
[`ci.yml`](../.github/workflows/ci.yml) runs
[`scripts/auto-changeset.mjs`](../scripts/auto-changeset.mjs), which combines three
signals:

| Signal                   | How it is derived                                                                                                                                                                                                          | Effect                                                                      |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Public API surface       | Diff of the core package between the merge base and the head: component tags, `@Prop`, `@Event` (including `eventName`), `@Method`, `--cryptorill-*` CSS custom properties, `export` lists and `package.json` entry points | Removing an identifier is `major`; adding one is `minor`                    |
| AI classifier (optional) | The same diff, sent to an OpenAI-compatible endpoint when `CHANGESET_AI_API_KEY` is set                                                                                                                                    | May raise the bump, never lower it; also writes the consumer-facing summary |
| Conventional Commits     | Pull request title and commit messages                                                                                                                                                                                     | Fallback only, used when the diff yields no signal                          |

Rules applied by the script:

1. The highest bump across the surface scan and the AI verdict wins.
2. A `!` in the header or a `BREAKING CHANGE:` / `BREAKING-CHANGE:` footer always forces `major`.
3. If nothing implies a release but published source changed, the bump falls back to `patch`.
4. The pull request title must still be a valid Conventional Commit, because squash merges use it as the commit message; its type is only a fallback for the bump.
5. A core change affects every wrapper: the Stencil build regenerates the framework proxies.
6. A wrapper-only change triggers a release of the whole fixed group, because the four packages always move together.
7. A package that does not exist on the base branch is brand new, so its first publish does not require a changeset.
8. A changeset is generated only when no existing changeset already covers the required bump.
9. Generated changesets list every package in the fixed group so the changelogs describe the release accurately.

When a changeset is missing, CI writes a single `.changeset/auto-<id>.md` that lists every
affected package, and commits it to the pull request branch as
`chore(changeset): auto-generate <bump> changeset`. Pull requests from forks cannot be
auto-committed, so they fail the check and must add the changeset manually. Add the
`skip-changeset` label to opt out (for example on a release pull request).

### Enabling the AI classifier

The classifier is optional and off by default. To enable it, add a repository secret
`CHANGESET_AI_API_KEY` with an API key for an OpenAI-compatible provider. Optional
repository variables:

| Variable                | Default                     | Purpose                    |
| ----------------------- | --------------------------- | -------------------------- |
| `CHANGESET_AI_MODEL`    | `gpt-4o-mini`               | Model name                 |
| `CHANGESET_AI_BASE_URL` | `https://api.openai.com/v1` | OpenAI-compatible base URL |

If the request fails, times out, or returns an invalid verdict, the script logs a warning
and continues with the deterministic surface scan, so CI never depends on the model being
available. The model can only raise the bump, never lower it.

## Changesets workflow

Every pull request that changes published behavior includes a changeset. CI generates it
automatically, so the manual step is only needed when you want a custom consumer-facing
summary or want to override the automatic decision:

```bash
bun run changeset
```

Choose the bump type using the semantic versioning policy above and write a
consumer-facing summary. Commit the generated `.changeset/*.md` file with the code.

To preview what CI would do locally:

```bash
bun run changeset:check   # fail if a changeset is missing
bun run changeset:auto    # write the changeset CI would generate
bun run packages:validate # verify registry and manifests
```

When the pull request is merged to `main`:

1. The **Release** GitHub Actions workflow runs `bun run version`, which:
   - calculates the next version from all pending changesets;
   - updates `version` in every affected `package.json`;
   - updates each package's `CHANGELOG.md`;
   - deletes consumed changeset files;
   - refreshes `bun.lock` with `bun install --lockfile-only`.
2. The workflow opens or updates a pull request titled `chore(release): version packages`.
3. Merging that pull request makes the workflow run `bun run release`, which:
   - builds the Stencil core, regenerating all framework proxies;
   - builds every wrapper (`tsc` for React and Vue, `ng-packagr` for Angular);
   - runs `changeset publish`, which publishes every package whose local version is not
     on npm yet;
   - publishes to `https://registry.npmjs.org/` using
     [npm trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC), with
     provenance attestations generated automatically;
   - creates a git tag per package, for example
     `@cryptorill/react-components@1.2.0`.

If a wrapper version is not on the registry yet, `changeset publish` publishes it even
without a version bump. That is how the initial `1.0.0` releases of the wrapper packages
are created.

Never edit `version` in a `package.json` by hand and never run `npm version` locally for a
release.

## First-time npm setup for a new package

Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers): the
release workflow authenticates with a short-lived OIDC token issued by GitHub Actions, so
there is no long-lived npm token or `NPM_TOKEN` secret to rotate.

Trusted publishing can only be configured for a package that already exists on the npm
registry, so each new package needs a one-time bootstrap:

1. Create the `@cryptorill` npm organization (or make sure the publishing account has
   access to the scope).
2. Build the package from the repository root:
   ```bash
   bun install
   bun run build
   ```
3. Publish the new package once with a traditional credential, from its publish directory:
   ```bash
   npm login
   npm publish --access public --workspace @cryptorill/react-components
   ```
   For Angular, publish from the generated directory because `publishConfig.directory`
   points npm at the `ng-packagr` output:
   ```bash
   cd packages/angular-components/dist
   npm publish --access public
   ```
4. Configure the trusted publisher for the package, either on
   [npmjs.com](https://www.npmjs.com/) under **Packages → @cryptorill/<package> → Settings →
   Trusted publishing** or with the npm CLI:
   ```bash
   npm trust github \
     --file release.yml \
     --repo cryptorill/web-components \
     --allow-publish
   ```
   The equivalent UI fields are:
   - **Organization or user:** `cryptorill`
   - **Repository:** `web-components`
   - **Workflow filename:** `release.yml` (filename only, including the `.yml` extension)
   - **Allowed actions:** allow **npm publish**. Configurations created after September 3, 2026 default to staged publishing only, so this must be selected explicitly for `changeset publish` to work.
5. Repeat steps 2–4 for every new package. The core package is already bootstrapped; the
   three framework wrappers need this one-time setup before their first automated release.
6. Complete a successful trusted publish within 2 days of creating the configuration. The
   first successful publish validates it and binds it to the repository's immutable
   identity; otherwise the configuration expires and must be recreated. Add a small `patch`
   changeset and merge the resulting release pull request to validate the configuration
   promptly.
7. Recommended after the first OIDC publish: in **Settings → Publishing access**, select
   **Require two-factor authentication and disallow tokens**, then revoke the old
   `NPM_TOKEN` secret and any unused automation tokens. This does not affect trusted
   publishing, which uses OIDC.
8. Confirm the repository is public if you want npm provenance attestations. Provenance is
   generated automatically for trusted publishes from public repositories and public
   packages. The release workflow already requests `id-token: write`, and every package has
   `publishConfig.access` set to `public`.

The npm CLI must be at least `11.5.1` on Node `22.14.0` or newer, and publishing must run on
GitHub-hosted runners (self-hosted runners are not supported).
[`release.yml`](../.github/workflows/release.yml) uses Node 24 and installs the latest npm
before publishing. Do not add `NODE_AUTH_TOKEN` or `NPM_TOKEN` to the publish step: the npm
CLI detects the OIDC environment automatically and no write token should be exposed.

## Adding a new framework package

1. Add an entry to [`packages/frameworks.json`](../packages/frameworks.json). Use `name`,
   `prefix` or `suffix` if the framework has a naming convention that differs from
   `@cryptorill/{framework}-components`.
2. Create `packages/<dir>/package.json` with:
   - the resolved npm name and the same version as the core package;
   - `publishConfig.access: "public"` and the public registry;
   - `dependencies` containing `"@cryptorill/web-components": "workspace:^"`;
   - the framework as a `peerDependencies` entry;
   - a `build` script and a `pack:check` script.
3. Add the output target to [`packages/web-components/stencil.config.ts`](../packages/web-components/stencil.config.ts)
   so the core build generates proxies into the new package.
4. Add the package to the `fixed` group in [`.changeset/config.json`](../.changeset/config.json).
5. Run `bun run packages:validate && bun run build && bun run pack:check`.
6. Complete the first-time npm setup above for the new package.

## Manual dry run

Validate what will be uploaded without publishing:

```bash
bun run verify            # validate + build + npm pack --dry-run for every package
```

The `files` field in each `package.json` limits the tarball contents. npm always adds
`package.json`, `README.md` and `LICENSE`. Angular publishes the `ng-packagr` `dist/`
directory through `publishConfig.directory`.

To inspect a single package:

```bash
bun run --cwd packages/react-components build
bun run --cwd packages/react-components pack:check
```

## Hotfixes

For an urgent fix:

1. Branch from `main`.
2. Apply the fix and add a `patch` changeset (`bun run changeset`).
3. Open and merge the pull request.
4. Merge the release pull request created by the workflow.

Because the packages are in a fixed group, the hotfix is published for the core and every
wrapper at the same version. If a broken version must be removed, prefer deprecating it
(`npm deprecate @cryptorill/web-components@<version> "<reason>"`) and publishing a fixed
version. `npm unpublish` is only a last resort within npm's 72-hour window.
