import { heldSend } from "@/lib/external-sends";
import type { WriteOutcome } from "@/lib/store";

import type { BoundDecision } from "../lib/bound-decision";
import type { AgentRun } from "../schemas/agent-run-schema";
import { agentRunsService, repliesService } from "../services";
import { type AgentRunStore, runPointer } from "./agent-run-store";

export async function rerunRun(
  store: AgentRunStore,
  workspaceId: string,
): Promise<WriteOutcome<AgentRun>> {
  const pointer = runPointer(store);
  if (!pointer) return { ok: true, data: null };
  const outcome = await store.getState().write("rerun", async (options) => {
    const accepted = await agentRunsService.rerun(
      workspaceId,
      pointer.id,
      options,
    );
    pointer.id = accepted.run_id;
    return null;
  });
  if (outcome.ok) await store.getState().load();
  return outcome;
}

export async function decideRun(
  store: AgentRunStore,
  workspaceId: string,
  { approvalId, body }: BoundDecision,
): Promise<WriteOutcome<AgentRun>> {
  const kind = store.getState().resource.data?.draft?.kind ?? "external_reply";
  const held = heldSend(kind, body.decision);
  if (held) return { ok: false, error: held };
  const outcome = await store.getState().write(
    "decide",
    async (options) => {
      await repliesService.decide(workspaceId, approvalId, body, options);
      return null;
    },
    { version: null, body: { approvalId, ...body } },
  );
  if (outcome.ok) await store.getState().load();
  return outcome;
}
// F3's two writes: run again under one key per press, and a bound decision on the run's approval through the existing decision.
