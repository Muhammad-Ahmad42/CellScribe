import type { Reply, ReplyApproval, TextBlock } from "../schemas/reply-schema";
import { regulatorDesk } from "./reply-regulator";
import { waitingSteps } from "./reply-states";

export const RIVERSIDE_REPLY_ID = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";

const DRAFTED = "2026-11-18T04:22:00Z";
const REQUESTED = "2026-11-18T04:40:00Z";
const CARE_LEAD = "Complaint replies: the care lead approves";
const MANAGER = "Complaint replies: a manager approves";

const paragraph = (text: string): TextBlock => ({
  kind: "paragraph",
  segments: [{ text }],
});

export const complaintRiverside: Reply = {
  ...regulatorDesk,
  id: RIVERSIDE_REPLY_ID,
  kind: "complaint_reply",
  title: "Reply to the complaint from Sector 7, Riverside",
  thread_label: "Sector 7, Riverside",
  email_type: "complaint",
  type_confidence_pct: 91,
  email_id: "019a8d1e-3d4e-7f50-8b6c-7d8e9f0a1b23",
  care_agent: "Sam Example",
  message: {
    ...regulatorDesk.message,
    sender_name: "Customer (masked)",
    sender_address: "customer@masked.example",
    received_at: "2026-11-18T04:10:00Z",
    subject: "Calls keep dropping in Sector 7",
    body: {
      format: "text",
      content:
        "My calls have dropped several times a day in Sector 7, Riverside since Monday. Please tell me when it will be fixed.",
    },
  },
  draft: {
    ...regulatorDesk.draft,
    subject: "Re: Calls keep dropping in Sector 7",
    attachments: [],
    body: [
      paragraph(
        "Thank you for telling us about the dropped calls in Sector 7, Riverside.",
      ),
      paragraph(
        "Our engineers found the cause on 17 Nov and are fixing it; calls should be steady again within two days.",
      ),
    ],
    written_at: DRAFTED,
    number_check: { matched: 0, total: 0, mismatches: [] },
  },
  recipients: {
    from_label: "North care mailbox",
    to: [{ label: "customer@masked.example", external: false }],
    cc: [],
  },
  approval: {
    id: "019a8d22-3c4d-7e5f-8061-7c8d9e0f1a23",
    status: "pending",
    decision: null,
    requested_at: REQUESTED,
    decided_by: null,
    decided_at: null,
    reason_label: null,
    content_hash:
      "sha256:e75caf026a8e278fc631d830b65b6cde984a996955bd64f7d64048765149593f",
    rule_label: CARE_LEAD,
    approver_label: "Care lead",
    waiting_for_you: false,
  },
  steps: waitingSteps(DRAFTED, REQUESTED, CARE_LEAD),
  figures: [],
  allowed_actions: [],
  withheld_actions: ["approve", "reject", "edit"].map((action) => ({
    action,
    code: "assigned_elsewhere" as const,
    reason: "This reply waits for Care lead.",
    required_roles: [],
  })),
};

function decidable(change: Partial<ReplyApproval>): Reply {
  const { approval } = complaintRiverside;
  const own = approval && { ...approval, waiting_for_you: true, ...change };
  return {
    ...complaintRiverside,
    approval: own,
    steps: waitingSteps(DRAFTED, REQUESTED, own?.rule_label ?? CARE_LEAD),
    allowed_actions: ["approve", "reject", "edit"],
    withheld_actions: [],
  };
}

export const complaintRiversideForYou = decidable({});

export const complaintUnassigned = decidable({
  rule_label: MANAGER,
  approver_label: "A manager",
});
// Mock only: the complaint reply, waiting for the care lead, for you, or for a manager where nobody is named (P40), with no figure.
