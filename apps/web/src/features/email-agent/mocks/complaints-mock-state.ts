import { offerMockApproval } from "@/lib/approvals/mocks/requested-approvals";
import { now } from "@/lib/clock";
import { scenarioFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import type { WriteOptions } from "@/lib/store";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { type MockMember, mockMember } from "@/lib/session/mocks/mock-member";

import { REPLY_TEXT_MAX } from "../schemas/reply-edit-schema";
import type {
  Complaint,
  ComplaintApproval,
  ComplaintPage,
} from "../schemas/complaint-schema";
import { offeredFor } from "./complaint-offer";
import { editedComplaint, sentForApproval } from "./complaints-edits";
import { listItemOf, orderedComplaints } from "./complaints-order";
import {
  failComplaint,
  forcedEditProblem,
  forcedSendProblem,
} from "./complaints-problems";
import { heldItems, labelsOf, mock, sync } from "./complaints-source";
import { assignedOnly, viewFor } from "./complaints-views";
import { REPLY_SOURCE } from "./reply-problems";

export { resetMockComplaints } from "./complaints-source";

export const sendKeys = createMockIdempotency<ComplaintApproval>();

const PAGE_SIZE = 50;
const STALE = { last_file_at: "2026-11-16T03:12:00Z", usual_at: "06:00" };
const PARTIAL = {
  files_loaded: 3,
  files_expected: 4,
  load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
};

function memberOf(workspaceId: string): MockMember {
  const member = workspaceId === NORTH.id ? mockMember(workspaceId) : null;
  return member ?? failComplaint("notFound");
}

function seenBy(member: MockMember): Complaint[] {
  sync();
  return heldItems().filter(
    (each) => !assignedOnly(member) || each.assignee?.id === member.userId,
  );
}

function marked(complaint: Complaint): Complaint {
  const scenario = scenarioFor(REPLY_SOURCE);
  const days = ["2026-11-15", "2026-11-16"];
  const coverage =
    scenario === "partial"
      ? { days_checked: days, days_missing: ["2026-11-17", "2026-11-18"] }
      : complaint.coverage;
  return {
    ...complaint,
    coverage: complaint.cells.length ? coverage : complaint.coverage,
    partial: scenario === "partial" ? PARTIAL : complaint.partial,
    stale: scenario === "stale" ? STALE : complaint.stale,
  };
}

function notify() {
  for (const listener of mock.listeners) listener();
}

export function subscribeMockComplaints(listener: () => void) {
  mock.listeners.add(listener);
  return () => mock.listeners.delete(listener);
}

export function mockComplaintPage(
  workspaceId: string,
  { cursor, limit }: { cursor?: string; limit?: number },
): ComplaintPage {
  const member = memberOf(workspaceId);
  const none = scenarioFor(REPLY_SOURCE) === "empty";
  const rows = none ? [] : orderedComplaints(seenBy(member));
  const from = Number(cursor ?? 0) || 0;
  const to = from + (limit ?? PAGE_SIZE);
  const data = rows
    .slice(from, to)
    .map((each) => listItemOf(viewFor(each, member)));
  const scenario = scenarioFor(REPLY_SOURCE);
  return {
    scope: assignedOnly(member) ? "assigned" : "all",
    total: rows.length,
    ...labelsOf(),
    data,
    next_cursor: to < rows.length ? String(to) : null,
    stale: scenario === "stale" ? STALE : null,
  };
}

export function mockComplaint(workspaceId: string, id: string): Complaint {
  const member = memberOf(workspaceId);
  const found = seenBy(member).find((each) => each.id === id);
  return found ? marked(viewFor(found, member)) : failComplaint("notFound");
}

function replaceWith(complaint: Complaint) {
  mock.edits.set(complaint.id, complaint);
  notify();
}

export function editMockDraft(
  workspaceId: string,
  replyId: string,
  text: string,
  { ifMatch }: WriteOptions,
): Complaint {
  const forced = forcedEditProblem();
  if (forced) failComplaint(forced);
  const member = memberOf(workspaceId);
  const found = seenBy(member).find((each) => each.draft?.reply_id === replyId);
  if (!found?.draft) return failComplaint("notFound");
  if (!viewFor(found, member).allowed_actions.includes("reply")) {
    failComplaint("forbidden");
  }
  if (!ifMatch) failComplaint("ifMatchRequired");
  if (ifMatch !== `"${found.draft.version}"`) failComplaint("contentChanged");
  if (!text.trim() || text.length > REPLY_TEXT_MAX) failComplaint("invalid");
  const at = new Date(now()).toISOString();
  replaceWith(editedComplaint(found, text, at, member));
  return mockComplaint(workspaceId, found.id);
}

function send(
  workspaceId: string,
  id: string,
  hash: string,
): ComplaintApproval {
  const forced = forcedSendProblem();
  if (forced) failComplaint(forced);
  const member = memberOf(workspaceId);
  const found = seenBy(member).find((each) => each.id === id);
  if (!found?.draft) return failComplaint("notFound");
  const view = viewFor(found, member);
  if (found.state === "waiting_for_approval") {
    failComplaint("alreadySentForApproval");
  }
  if (!view.allowed_actions.includes("send_for_approval")) {
    failComplaint("forbidden");
  }
  if (hash !== found.draft.content_hash) failComplaint("contentChanged");
  const at = new Date(now()).toISOString();
  const sent = sentForApproval(found, at, member);
  replaceWith(sent);
  const approval = sent.approval ?? failComplaint("notFound");
  offerMockApproval(offeredFor(sent, approval.id, at));
  emitMockLiveEvent({
    type: "approval.requested",
    resource_type: "approval",
    resource_id: approval.id,
    version: hash,
  });
  return approval;
}

export function sendMockForApproval(
  workspaceId: string,
  id: string,
  hash: string,
  { idempotencyKey }: Pick<WriteOptions, "idempotencyKey">,
): ComplaintApproval {
  const request = { workspaceId, id, hash };
  return sendKeys.run(idempotencyKey, request, () =>
    send(workspaceId, id, hash),
  );
}
// Mock only: F8's complaints as the API answers them to this person; an edit checks If-Match and text, a send its hash and key.
