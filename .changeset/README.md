# Changesets

This directory contains [Changesets](https://github.com/changesets/changesets) — small Markdown files that describe what changed in a pull request and which semantic version bump the change requires.

## You do not have to pick the bump

CI decides the bump for you. The `version-bump` job in
[`ci.yml`](../.github/workflows/ci.yml) runs
[`scripts/auto-changeset.mjs`](../scripts/auto-changeset.mjs), which:

1. compares the public API surface at the merge base with the pull request head —
   removing a component tag, prop, event, method, CSS custom property, export or
   package entry point is `major`, adding one is `minor`;
2. optionally asks an LLM to classify the same diff when the
   `CHANGESET_AI_API_KEY` secret is configured; the model can raise the bump but
   never lower it, and it writes the consumer-facing summary;
3. falls back to the Conventional Commit type of the pull request title and
   commits when the diff yields no signal;
4. falls back to `patch` when published source changed but nothing else applies.

When a changeset is missing, CI writes `.changeset/auto-<id>.md`, commits it to
the pull request branch, and reports the bump and the detected signals in the job
summary. Add the `skip-changeset` label to opt out.

## Adding a changeset manually

You only need to run the interactive command when you want a custom
consumer-facing summary or want to override the automatic decision:

```bash
bun run changeset
```

Commit the generated `.changeset/<random-name>.md` file together with the code
change. A changeset may list several packages; the four packages are in a fixed
group, so a release always publishes them at the same version.

To preview what CI would do locally:

```bash
bun run changeset:check   # fail if a changeset is missing
bun run changeset:auto    # write the changeset CI would generate
```

## Bump rules

See [`docs/releasing.md`](../docs/releasing.md) for the full semantic versioning
policy. In short:

- `major` — breaking changes to components, attributes/properties, events, CSS custom properties, or export paths;
- `minor` — backwards-compatible features and new components;
- `patch` — backwards-compatible fixes, documentation, and internal changes.

Do not edit versions in a `package.json` by hand. The release workflow runs
`changeset version`, which calculates the next version from the accumulated
changesets, updates every affected `CHANGELOG.md`, and refreshes the workspace
lockfile.
