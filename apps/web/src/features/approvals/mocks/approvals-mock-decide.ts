import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import type { WriteOptions } from "@/lib/store";

import type { Approval, ApprovalDecision } from "../schemas/approval-schema";
import { DECISION_VARIANTS, fail } from "./approval-problems";
import { mockMembership } from "./approvals-membership";
import { decidedCopy } from "./approvals-mock-follow";
import {
  mockDecidedToday,
  mockWaitingForOthers,
  mockWaitingForYou,
  recordMockDecision,
  refuseMockDecision,
} from "./approvals-mock-state";

const answers = createMockIdempotency<Approval>();

function forceVariant(approvalId: string) {
  const forced = DECISION_VARIANTS[variantFor("approvals") ?? ""];
  if (!forced) return;
  if (forced === "forbidden") refuseMockDecision(approvalId);
  fail(forced);
}

function pendingItem(workspaceId: string, approvalId: string): Approval {
  const named = ({ id }: Approval) => id === approvalId;
  const item = mockWaitingForYou(workspaceId).find(named);
  if (item) return item;
  if (mockDecidedToday(workspaceId).some(named)) fail("approvalAlreadyDecided");
  if (mockWaitingForOthers(workspaceId).some(named)) fail("forbidden");
  return fail("notFound");
}

function decide(
  workspaceId: string,
  approvalId: string,
  body: ApprovalDecision,
): Approval {
  forceVariant(approvalId);
  const item = pendingItem(workspaceId, approvalId);
  const action = body.decision === "rejected" ? "reject" : "approve";
  if (!item.allowed_actions.includes(action)) fail("forbidden");
  if (item.content_hash !== body.content_hash) fail("contentChanged");
  const verdict =
    body.decision === "rejected" ? `rejected:${body.reason_code}` : "approved";
  const decided = decidedCopy(item, verdict, mockMembership(workspaceId));
  if (!decided) fail("notFound");
  recordMockDecision(decided);
  emitMockLiveEvent({
    type: "approval.decided",
    resource_type: "approval",
    resource_id: approvalId,
    version: verdict,
  });
  return decided;
}

export function decideMockApproval(
  workspaceId: string,
  approvalId: string,
  body: ApprovalDecision,
  { idempotencyKey }: WriteOptions,
): Approval {
  const request = { workspaceId, approvalId, body };
  return answers.run(idempotencyKey, request, () =>
    decide(workspaceId, approvalId, body),
  );
}
// Mock only: a decision under its key, refused as the contract says (404, 409, 403, 412) or as the variant forces, then raised live.
