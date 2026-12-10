import { beforeEach, describe, expect, it } from "vitest";

import {
  clearOfferedApprovals,
  offerMockApproval,
} from "@/lib/approvals/mocks/requested-approvals";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  mockWaitingForOthers,
  resetMockApprovals,
} from "./approvals-mock-state";

const ID = "019a8e01-1a2b-7c3d-8e4f-5a6b7c8d9e0f";
const HASH = `sha256:${"f8".padEnd(32, "0")}`;

describe("E7's Waiting for others follows a complaint sent for approval (P222)", () => {
  beforeEach(() => {
    resetMockApprovals();
    clearOfferedApprovals();
  });

  it("lists the offered item once its approval.requested arrives", () => {
    const before = mockWaitingForOthers(NORTH.id).length;
    offerMockApproval({
      id: ID,
      subject_type: "complaint_reply",
      title: "Harbour Road · reply to a complaint",
      label: "Harbour Road",
      requested_at: "2026-11-18T05:30:00Z",
      why: "Complaint replies: the care lead approves",
      approver_label: "Care lead",
      target: {
        nav_id: "emailAgent.reply",
        params: { workspaceId: NORTH.id, replyId: ID },
        query: {},
      },
      content_hash: HASH,
      detail: "Customer details masked",
    });
    emitMockLiveEvent({
      type: "approval.requested",
      resource_type: "approval",
      resource_id: ID,
      version: HASH,
    });
    const after = mockWaitingForOthers(NORTH.id);
    expect(after).toHaveLength(before + 1);
    expect(after[0]?.label).toBe("Harbour Road");
  });
});
// Tests that an approval another feature's mock asks for (F8's complaint reply) shows under E7's Waiting for others.
