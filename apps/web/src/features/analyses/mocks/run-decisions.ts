import { getMockControls, variantFor } from "@/lib/mock/controls";
import { playedMockEvents } from "@/lib/realtime/mocks";

import type { Run } from "../schemas/run-schema";

export const NOTE_APPROVAL_ID = "019a8c42-8c33-7d44-9e55-af66b077c802";

const DECIDED = "approval.decided";
const NOTE_SOURCE = "worklist";

const held = { key: "", seen: 0, decision: null as string | null };

function sync() {
  const { release, rolePreset } = getMockControls();
  const key = `${variantFor(NOTE_SOURCE) ?? ""}|${release}|${rolePreset}`;
  const events = playedMockEvents(DECIDED);
  if (key !== held.key) {
    if (held.key) held.seen = events.length;
    held.key = key;
    held.decision = null;
  }
  for (const { resource_id, version } of events.slice(held.seen)) {
    if (resource_id !== NOTE_APPROVAL_ID) continue;
    held.decision ??= (version ?? "").split(":")[0] ?? null;
  }
  held.seen = events.length;
}

export function resetRunDecisions() {
  held.key = "";
  held.decision = null;
  held.seen = playedMockEvents(DECIDED).length;
}

export function withNoteDecision(run: Run): Run {
  sync();
  const { decision } = held;
  if (!run.summary || !["approved", "rejected"].includes(decision ?? "")) {
    return run;
  }
  const { notes } = run.summary;
  if (notes.value === null) return run;
  const counts = notes.value;
  const decided = {
    ...notes,
    value: {
      ...counts,
      waiting: Math.max(counts.waiting - 1, 0),
      for_you: Math.max(counts.for_you - 1, 0),
      approved: counts.approved + (decision === "approved" ? 1 : 0),
    },
  };
  return { ...run, summary: { ...run.summary, notes: decided } };
}
// Mock only: the run's notes stat follows a decision on the note that waits for you, also one made before this code loaded.
