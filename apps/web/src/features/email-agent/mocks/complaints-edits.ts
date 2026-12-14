import { mockContentHash } from "@/lib/mock";
import type { MockMember } from "@/lib/session/mocks/mock-member";

import type { Complaint } from "../schemas/complaint-schema";
import type { ReplyStep } from "../schemas/reply-schema";
import { repliesFixtures } from "./replies.fixtures";
import { approvalOf, RULE_LEAD, stepsOf } from "./complaints-base";
import { FIGURE_FACT } from "./complaints-harbour-draft";
import { checkedDraft } from "./reply-number-check";
import { step } from "./reply-states";

const hashOf = (version: number) => mockContentHash(`complaint-v${version}`);

function asReply(complaint: Complaint) {
  const base = repliesFixtures.regulatorDesk;
  const label = "Cells serving the place";
  const figure = {
    fact_id: FIGURE_FACT,
    label,
    value: complaint.cells.length,
    unit: "cells",
    sources: [{ fact_id: FIGURE_FACT, label }],
    no_cause: false,
  };
  const body = { format: "text" as const, content: complaint.message.text };
  return {
    ...base,
    figures: complaint.cells.length ? [figure] : [],
    message: { ...base.message, body },
  };
}

function editedSteps(complaint: Complaint, at: string, by: string) {
  const { matched, total, mismatches } = complaint.draft?.number_check ?? {
    matched: 0,
    total: 0,
    mismatches: [],
  };
  const line = total
    ? `${matched} of ${total} figures match the source rows`
    : "No figures in the reply";
  const edited = step("edited", "done", at, { by_name: by, by_you: true });
  const checked = step("checked", mismatches.length ? "failed" : "done", at, {
    line,
  });
  const kept = complaint.steps.filter(
    ({ kind }) => kind !== "edited" && kind !== "checked",
  );
  return kept.flatMap((each) =>
    each.kind === "drafted" ? [each, edited, checked] : [each],
  );
}

export function editedComplaint(
  complaint: Complaint,
  text: string,
  at: string,
  member: MockMember,
): Complaint {
  const { draft } = complaint;
  if (!draft) return complaint;
  const version = draft.version + 1;
  const written_by = {
    kind: "person" as const,
    name: member.userName,
    user_id: member.userId,
  };
  const checked = checkedDraft(asReply(complaint), text);
  const next: Complaint = {
    ...complaint,
    draft: {
      ...draft,
      ...checked,
      written_by,
      written_at: at,
      fallback: null,
      version,
      content_hash: hashOf(version),
    },
  };
  return { ...next, steps: editedSteps(next, at, member.userName) };
}

function waitingSteps(complaint: Complaint, at: string): ReplyStep[] {
  const head = complaint.steps.filter(({ state }) => state === "done");
  const tail = stepsOf(
    ["waiting", "current", at, RULE_LEAD],
    ["approved", "to_do", null],
    ["sent", "to_do", null],
  );
  return [...head, ...tail];
}

export function sentForApproval(
  complaint: Complaint,
  at: string,
  member: MockMember,
): Complaint {
  const id = `${complaint.id.slice(0, -1)}f`;
  const requested_by = { id: member.userId, name: member.userName };
  return {
    ...complaint,
    state: "waiting_for_approval",
    approval: approvalOf({ id, requested_at: at, requested_by }),
    steps: waitingSteps(complaint, at),
  };
}
// Mock only: a complaint after the person's edit (a new version and hash, the number check run again) or after it is sent for approval.
