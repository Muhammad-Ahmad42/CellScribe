import { reasonLabelOf } from "@/lib/approvals/mocks/reason-label";
import { now } from "@/lib/clock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { playedMockEvents } from "@/lib/realtime/mocks";

import type { Complaint } from "../schemas/complaint-schema";
import { complaintsFixtures } from "./complaints.fixtures";
import { LEAD, stepsOf } from "./complaints-base";
import {
  failed,
  figureHeld,
  placeNotMatched,
  returned,
} from "./complaints-more";
import { REPLY_SOURCE } from "./reply-problems";

const SWAPS: Readonly<Record<string, Complaint>> = {
  complaintsPlaceNotMatched: placeNotMatched,
  complaintsFigureHeld: figureHeld,
  complaintsReturned: returned,
  complaintsFailed: failed,
};

const DECIDED = "approval.decided";

export const mock = {
  key: "",
  seen: 0,
  edits: new Map<string, Complaint>(),
  listeners: new Set<() => void>(),
};

function baseItems(): Complaint[] {
  const variant = variantFor(REPLY_SOURCE) ?? "";
  const name =
    variant === "complaintsLong"
      ? "long"
      : variant === "complaintsNobodyNamed"
        ? "nobodyNamed"
        : "all";
  const swap = SWAPS[variant];
  return complaintsFixtures[name].items.map((each) =>
    swap && swap.id === each.id ? swap : each,
  );
}

export const labelsOf = () => {
  const named = variantFor(REPLY_SOURCE) === "complaintsNobodyNamed";
  const { approver_label, rule_label } = named
    ? complaintsFixtures.nobodyNamed
    : complaintsFixtures.all;
  return { approver_label, rule_label };
};

function decide(approvalId: string | null, verdict: string | null) {
  const [decision, reason] = (verdict ?? "").split(":");
  if (decision !== "approved" && decision !== "rejected") return;
  const at = new Date(now()).toISOString();
  for (const each of heldItems()) {
    const { approval } = each;
    if (approval?.id !== approvalId || approval.status !== "pending") continue;
    const sent = decision === "approved";
    const label = reasonLabelOf("complaint_reply", reason ?? "other");
    const outcome = sent
      ? stepsOf(["approved", "done", at], ["sent", "done", at])
      : stepsOf(["rejected", "done", at], ["waiting", "to_do", null]);
    mock.edits.set(each.id, {
      ...each,
      state: sent ? "sent" : "returned",
      sent_at: sent ? at : null,
      approval: {
        ...approval,
        status: "decided",
        decision,
        decided_by: LEAD,
        decided_at: at,
        reason_label: sent ? null : label,
      },
      steps: [
        ...each.steps.filter(({ state }) => state === "done"),
        ...outcome,
      ],
    });
  }
}

export function heldItems(): Complaint[] {
  return baseItems().map((each) => mock.edits.get(each.id) ?? each);
}

export function sync() {
  const events = playedMockEvents(DECIDED);
  const key = `${variantFor(REPLY_SOURCE) ?? ""}|${getMockControls().release}`;
  if (key !== mock.key) {
    if (mock.key) mock.seen = events.length;
    mock.key = key;
    mock.edits.clear();
  }
  for (const { resource_id, version } of events.slice(mock.seen)) {
    decide(resource_id, version);
  }
  mock.seen = events.length;
}

export function resetMockComplaints() {
  mock.key = "";
  mock.seen = playedMockEvents(DECIDED).length;
  mock.edits.clear();
}
// Mock only: the complaints a variant picks, kept after edits and sends, and moved on by the decisions F5 and E7 raise.
