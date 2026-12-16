// Starts the repo's fake TAP REST v1 server (src/__tests__/fake-tap.ts) on a fixed port
// so the built CLI can be driven against it by hand.
// Usage: pnpm exec tsx .claude/skills/verify-tap-cli/scripts/serve-fake-tap.ts [port]
import { startFakeTap, CAMPAIGN_ID } from "../../../../src/__tests__/fake-tap.js";

const port = Number(process.argv[2] ?? 8799);
const tap = await startFakeTap({}, port);
console.log(`fake TAP listening on ${tap.url}`);
console.log(`campaign id: ${CAMPAIGN_ID}`);
process.on("SIGTERM", () => tap.close().then(() => process.exit(0)));
process.on("SIGINT", () => tap.close().then(() => process.exit(0)));
