---
name: verify-tap-cli
description: Prove a tap-cli change works without a TAP API key. Runs typecheck, lint, vitest and the tsup build, then drives the built `tap` binary offline against the repo's fake TAP REST v1 server and a throwaway HOME (help, auth status, campaigns, contacts, queue, send, doctor, config precedence). Use after any change under src/ and before opening a PR.
---

Facts about the repo (commands, the REST-only rule, what `tap send` may do) are in `CLAUDE.md`. This is the order to run things in and what good output looks like. There is no CI workflow in this repo, so these checks are the only gate.

## 1. Static checks

```bash
pnpm install --frozen-lockfile
pnpm typecheck     # tsc --noEmit, silent on success
pnpm lint          # eslint src/; warnings (no-explicit-any) are expected, errors are not
pnpm test          # vitest; 93 tests across 8 files, about 8 s
pnpm build         # tsup to dist/cli.js, ends "Build success"
```

`pnpm test` already drives the CLI end to end: `src/__tests__/cli-rest.test.ts` spawns `src/cli.ts` against the fake server in `src/__tests__/fake-tap.ts`. Extend that fake and those tests when you add a command, so the behaviour is covered without a key.

Trap: `src/__tests__/rest-only.guardrail.test.ts` holds an `ALLOWED` list of every API route the CLI may call. A new call fails that test until you add the route to the list, and no approve or send route may ever go on it.

## 2. Drive the built binary offline

Use a throwaway `HOME` (the CLI keeps its config at `$HOME/.tap/config.json`) and the fake server. Never point these at a real key or the live TAP URL.

```bash
pnpm exec tsx ${CLAUDE_SKILL_DIR}/scripts/serve-fake-tap.ts 8799 & SRV=$!   # prints "fake TAP listening on http://127.0.0.1:8799" and a campaign id
export HOME=$(mktemp -d) NO_COLOR=1 TAP_URL=http://127.0.0.1:8799
export TAP_API_KEY=tap_ak_$(printf 'a%.0s' $(seq 1 40))   # keys must be tap_ak_ plus enough characters to reach 40 in total
C=0b6f7a52-1c1d-4e0a-9d3e-5a1f2c3b4d5e                    # the fake's campaign id

node dist/cli.js --version        # banner box with v0.5.0 (the version is hard-coded in src/program.ts)
node dist/cli.js auth status      # "Authenticated (REST v1)", key masked, "(from TAP_API_KEY)"
node dist/cli.js campaigns list   # one row: Night Drive, sadact, active
node dist/cli.js queue            # "Queue is clear" (the fake's queue holds no actions)
node dist/cli.js send $C          # table of 5 pitches that still need you, then "The CLI never sends a pitch."
node dist/cli.js stats            # prints the TAP home link; no stats endpoint exists in v1
node dist/cli.js doctor           # all green except "MCP package resolvable", which makes one real read to the npm registry
kill $SRV
```

Config handling, with `TAP_API_KEY` and `TAP_URL` unset (`env -u TAP_API_KEY -u TAP_URL ...`):

- no key at all: `campaigns list` prints "No TAP API key configured" and exits non-zero;
- `TAP_API_KEY=notakey`: "TAP_API_KEY must start with tap_ak_";
- a `$HOME/.tap/config.json` of `{"apiKey": "...", "tapUrl": "http://127.0.0.1:8799"}`: `auth status` shows the key `(from <path>/.tap/config.json)`;
- both set: the environment wins and `auth status` warns that `TAP_API_KEY` overrides the saved key.

## Traps

- `tap auth login` and `tap mcp setup --write` use interactive prompts (`@clack/prompts`). In a shell without a TTY (an agent's Bash tool, CI) they crash with `ERR_TTY_INIT_FAILED` and a stack trace instead of a message. That is a known gap, not a regression from your change. Their logic is covered by `key-validation.test.ts` and `mcp-config.test.ts`. `tap mcp setup` without `--write` is safe and prints the config with the key masked.
- `tap auth login --api-key` takes no value. There is no `tap auth logout`; the stored key is the `apiKey` field of `~/.tap/config.json`.
- Several commands (`stats`, `watch`, `discover`) only print a TAP link because v1 has no endpoint for them. Do not report that as broken.

## Not run here (needs a real key or a TTY)

Any call to the live TAP API (`campaigns`, `contacts`, `pitch`, `outcome`, `import`, `skill` against totalaudiopromo.com), `tap auth login` end to end, `tap mcp setup --write`, interactive mode (`tap` with no arguments), and `tap open` (launches a browser).
