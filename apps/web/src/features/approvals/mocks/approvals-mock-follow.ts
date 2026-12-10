import { reasonLabelOf } from "@/lib/approvals/mocks/reason-label";
import { now } from "@/lib/clock";
import { playedMockEvents } from "@/lib/realtime/mocks";
import type { MockMember } from "@/lib/session/mocks/mock-member";

import type { Approval } from "../schemas/approval-schema";
import { sendsOnApproval } from "./approval-access";

const FOLLOWED = ["approval.decided", "approval.requested"] as const;
type Followed = (typeof FOLLOWED)[number];

const seen: Record<Followed, number> = {
  "approval.decided": 0,
  "approval.requested": 0,
};

export function newMockEvents(type: Followed) {
  const events = playedMockEvents(type);
  const fresh = events.slice(seen[type]);
  seen[type] = events.length;
  return fresh;
}

export function skipMockEvents() {
  for (const type of FOLLOWED) seen[type] = playedMockEvents(type).length;
}

export function decidedCopy(
  item: Approval,
  verdict: string | null,
  member: MockMember,
): Approval | null {
  const [decision, code] = (verdict ?? "").split(":");
  if (decision !== "approved" && decision !== "rejected") return null;
  const at = new Date(now()).toISOString();
  const sends = decision === "approved" && sendsOnApproval(item);
  return {
    ...item,
    status: "decided",
    decision,
    decided_by: { id: member.userId, name: member.userName },
    decided_at: at,
    reason_label: code ? reasonLabelOf(item.subject_type, code) : null,
    sent_at: sends ? at : null,
    allowed_actions: [],
    withheld_actions: [],
  };
}
// Mock only: the decisions and new hashes other mocks raise (D4's, F5's), each read once, and an item as the API answers it decided.
