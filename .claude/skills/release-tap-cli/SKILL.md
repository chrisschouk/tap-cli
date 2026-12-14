---
name: release-tap-cli
description: Cut a tap-cli release to npm as @totalaudiopromo/tap-cli. Bumps the version, turns the CHANGELOG Unreleased section into a dated entry, verifies, packs, tags and publishes. Only runs when typed as /release-tap-cli.
disable-model-invocation: true
---

Publishing and tagging are irreversible. Every step that touches npm or the git remote is a hand-over point: show the diff and the `npm pack` output, then wait for the person who typed the command.

The procedure comes from the "Publish flow" section of `CLAUDE.md`, `CHANGELOG.md` and the `prepublishOnly` script in `package.json`. It has not been run end to end in the check that wrote this skill, because publishing is a side effect.

1. Start from an up to date `main` in a clean worktree. Product work lands through a PR, so the version bump is a PR of its own. Never push to `main`.
2. Choose the version (semver; the 0.x line has used minor bumps for breaking changes). Update both places:
   - `package.json` `version`
   - `export const VERSION` in `src/program.ts` (the banner reads it)
3. In `CHANGELOG.md`, rename `## Unreleased` to `## X.Y.Z` and open a fresh empty `## Unreleased` above it if more work is queued. No dates appear in this file's headings; keep that style. Breaking changes (the REST-only change landed with a `!` commit) go first in the entry.
4. Run the `verify-tap-cli` skill in full.
5. `npm pack --dry-run`: expect 7 files (`dist/cli.js` and chunks, `LICENSE`, `README.md`, `package.json`), no config or `.env`.
6. Merge the version PR, then tag the merge commit `vX.Y.Z`.
7. Publish with `npm publish`. `prepublishOnly` runs `pnpm test && pnpm build`, so a failing test stops it. The scoped package needs write access to the `@totalaudiopromo` org and an npm automation token in `~/.npmrc`, because an interactive 2FA prompt blocks non-interactive runs. Check the token type, and do not read or print that file.
8. After publish, from a fresh directory: `npx -y @totalaudiopromo/tap-cli@X.Y.Z --version`.
