import { now } from "@/lib/clock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import type { WriteOptions } from "@/lib/store";

import { REPLY_TEXT_MAX } from "../schemas/reply-edit-schema";
import type { ApprovalDecision, Reply } from "../schemas/reply-schema";
import {
  changeMockReply,
  mockReply,
  mockReplyByApproval,
  refuseMockReply,
} from "./replies-mock-state";
import { replyMember } from "./reply-access";
import { editedReply } from "./reply-edit";
import { fail, forcedBy } from "./reply-problems";

const answers = createMockIdempotency<null>();

function raiseEdit({ id, version, approval }: Reply) {
  emitMockLiveEvent({
    type: "reply.updated",
    resource_type: "reply",
    resource_id: id,
    version: String(version),
  });
  if (!approval) return;
  emitMockLiveEvent({
    type: "approval.requested",
    resource_type: "approval",
    resource_id: approval.id,
    version: approval.content_hash,
  });
}

export function editMockReply(
  workspaceId: string,
  replyId: string,
  text: string,
  { ifMatch }: WriteOptions,
): Reply {
  const forced = forcedBy(["contentChanged", "replyInvalid"]);
  if (forced) fail(forced);
  const reply = mockReply(workspaceId, replyId);
  if (!reply) fail("notFound");
  if (!reply.allowed_actions.includes("edit")) fail("decisionForbidden");
  if (!ifMatch) fail("ifMatchRequired");
  if (ifMatch !== `"${reply.version}"`) fail("contentChanged");
  if (!text.trim() || text.length > REPLY_TEXT_MAX) fail("replyInvalid");
  const at = new Date(now()).toISOString();
  const member = replyMember(workspaceId);
  changeMockReply(replyId, (held) => editedReply(held, text, at, member));
  const edited = mockReply(workspaceId, replyId);
  if (!edited) fail("notFound");
  raiseEdit(edited);
  return edited;
}

function forceDecision(approvalId: string) {
  const forced = forcedBy([
    "decisionAlreadyDecided",
    "decisionGone",
    "decisionForbidden",
    "decisionRateLimited",
    "decisionTimeout",
    "contentChanged",
  ]);
  if (!forced) return;
  if (forced === "decisionForbidden") refuseMockReply(approvalId);
  fail(forced);
}

function decide(
  workspaceId: string,
  approvalId: string,
  body: ApprovalDecision,
): null {
  forceDecision(approvalId);
  const reply = mockReplyByApproval(workspaceId, approvalId);
  if (!reply?.approval) fail("notFound");
  const { status, content_hash } = reply.approval;
  if (status !== "pending") fail("decisionAlreadyDecided");
  const action = body.decision === "rejected" ? "reject" : "approve";
  if (!reply.allowed_actions.includes(action)) fail("decisionForbidden");
  if (content_hash !== body.content_hash) fail("contentChanged");
  const code = body.decision === "rejected" ? `:${body.reason_code}` : "";
  emitMockLiveEvent({
    type: "approval.decided",
    resource_type: "approval",
    resource_id: approvalId,
    version: `${body.decision}${code}`,
  });
  return null;
}

export function decideMockReply(
  workspaceId: string,
  approvalId: string,
  body: ApprovalDecision,
  { idempotencyKey }: WriteOptions,
) {
  const request = { workspaceId, approvalId, body };
  answers.run(idempotencyKey, request, () =>
    decide(workspaceId, approvalId, body),
  );
}
// Mock only: an edit checks its If-Match, role and text; a decision its status, role and hash, under its key; variants force the rest.
