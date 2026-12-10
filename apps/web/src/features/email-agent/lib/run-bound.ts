import type { AgentRun } from "../schemas/agent-run-schema";
import type { BoundDecision } from "./bound-decision";

export function bindRunApproval(run: AgentRun): BoundDecision | null {
  const approval = run.release?.approval;
  if (!approval) return null;
  return {
    approvalId: approval.id,
    body: { decision: "approved", content_hash: approval.content_hash },
  };
}

export function runStillBound(run: AgentRun | null, bound: BoundDecision) {
  const approval = run?.release?.approval;
  return (
    approval?.id === bound.approvalId &&
    approval.content_hash === bound.body.content_hash
  );
}

export function runStillWaiting(run: AgentRun | null, bound: BoundDecision) {
  return (
    runStillBound(run, bound) && run?.release?.approval?.status === "pending"
  );
}
// The decision bound when a person presses on F3 (F3 §7): the approval and content hash they saw, and whether the run still holds them.
