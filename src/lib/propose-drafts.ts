/**
 * Put saved drafts up for approval, so that a person can be asked about them.
 * TAP moves the draft into the approval queue and nothing more: it stays
 * unapproved and unsent until a signed-in person approves it.
 */

import { restRequest, TapApiError } from "./rest.js";

const PROPOSE_TIMEOUT_MS = 15_000;

/** The route asks for a reason and a confidence. A person chose these drafts, so there is no doubt to report. */
const PROPOSAL = { reason: "Chosen from the saved drafts", confidence: 1, agent_name: "tap-cli" };

export interface RefusedDraft {
  id: string;
  reason: string;
}

/** TAP will not take this one draft (gone, or its contact has moved on). Any other failure stops the command. */
const refusesOneDraft = (err: unknown): err is TapApiError => err instanceof TapApiError && [404, 409, 422].includes(err.status);

/** The drafts TAP refused, with its reason for each. Proposing a draft twice is harmless. */
export async function proposeDrafts(ids: string[]): Promise<RefusedDraft[]> {
  const refused: RefusedDraft[] = [];
  for (const id of ids) {
    try {
      await restRequest(`/api/v1/pitches/${encodeURIComponent(id)}/propose`, { method: "POST", body: PROPOSAL, timeoutMs: PROPOSE_TIMEOUT_MS });
    } catch (err) {
      if (!refusesOneDraft(err)) throw err;
      refused.push({ id, reason: err.message });
    }
  }
  return refused;
}
