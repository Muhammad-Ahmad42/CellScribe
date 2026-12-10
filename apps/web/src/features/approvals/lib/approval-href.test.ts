import { approvalSubjectTypeValues } from "@cellscribe/contracts";
import { describe, expect, it } from "vitest";

import { approvalItem, noteOnNr04122, target } from "../mocks/approval-items";
import type { Approval, ApprovalSubjectType } from "../schemas/approval-schema";
import { reviewHref } from "./approval-href";
import { APPROVAL_TYPES } from "./approval-types";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const ID = "019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04";
const all = () => true;

const reply = target("emailAgent.reply", { replyId: ID });
const replyPage = `/email-agent/replies/${ID}?from=approvals`;

const PAGES: Record<ApprovalSubjectType, [Approval["target"], string]> = {
  note: [
    target("worklist.issue", { issueId: ID }),
    `/issues/${ID}?from=approvals`,
  ],
  reply: [reply, replyPage],
  complaint_reply: [reply, replyPage],
  external_reply: [reply, replyPage],
  report: [
    target("reports.preview", { reportId: ID }),
    `/reports/${ID}?from=approvals`,
  ],
  compliance_pack: [
    target("reports.compliancePacks", {}, { pack: ID }),
    `/compliance-packs?from=approvals&pack=${ID}`,
  ],
  ticket: [
    target("emailAgent.emailRun", { emailId: ID }),
    `/email-agent/emails/${ID}?from=approvals`,
  ],
  change_draft: [
    target("changes.proposal", { proposalId: ID }),
    `/change-proposals/${ID}?from=approvals`,
  ],
  recipient_list_change: [
    target("settings.recipientLists", {}, { change: ID }),
    `/settings/recipient-lists?from=approvals&change=${ID}`,
  ],
};

function itemOf(type: ApprovalSubjectType): Approval {
  const [to] = PAGES[type];
  return approvalItem({ ...noteOnNr04122, subject_type: type, target: to });
}

describe("E7 opens each item type's page", () => {
  it.each(approvalSubjectTypeValues)("%s", (type) => {
    expect(reviewHref(itemOf(type), WS, all)).toBe(`/w/${WS}${PAGES[type][1]}`);
  });

  it.each(approvalSubjectTypeValues)(
    "gives no link to a %s without its page's view capability",
    (type) => {
      const { view } = APPROVAL_TYPES[type];
      const can = (capability: string) => capability !== view;
      expect(reviewHref(itemOf(type), WS, can)).toBeNull();
    },
  );

  it("gives no link in another workspace", () => {
    const south = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";
    expect(reviewHref(noteOnNr04122, south, all)).toBeNull();
  });
});
// Unit tests of Review's link (E7 §4.2, AC11): all nine types' pages with ?from=approvals, and none without the page's view.
