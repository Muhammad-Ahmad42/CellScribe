import type { ApprovalDecision, Reply } from "../schemas/reply-schema";

export interface BoundDecision {
  approvalId: string;
  body: ApprovalDecision;
}

export function bindApproval(reply: Reply): BoundDecision | null {
  if (!reply.approval) return null;
  return {
    approvalId: reply.approval.id,
    body: { decision: "approved", content_hash: reply.approval.content_hash },
  };
}

export function stillBound(reply: Reply | null, bound: BoundDecision): boolean {
  const approval = reply?.approval;
  return (
    approval?.id === bound.approvalId &&
    approval.content_hash === bound.body.content_hash
  );
}

export function stillWaiting(
  reply: Reply | null,
  bound: BoundDecision,
): boolean {
  return stillBound(reply, bound) && reply?.approval?.status === "pending";
}
// The decision bound when a person presses (F5 §7): the approval and the content hash they saw, and whether the reply still holds them.
