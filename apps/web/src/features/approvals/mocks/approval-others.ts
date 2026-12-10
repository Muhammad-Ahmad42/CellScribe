import type { Approval } from "../schemas/approval-schema";
import {
  approvalItem,
  hashOf,
  RIVERSIDE_REPLY_ID,
  SOUTH_REPLY_ID,
  target,
} from "./approval-items";

const issue = (issueId: string) => target("worklist.issue", { issueId });
const none: Approval["allowed_actions"] = [];

export const waitingForOthers: Approval[] = [
  approvalItem(
    {
      id: "019a8d22-3c4d-7e5f-8061-7c8d9e0f1a23",
      subject_type: "complaint_reply",
      title: "Sector 7, Riverside · reply to a dropped-calls complaint",
      label: "Sector 7, Riverside",
      requested_at: "2026-11-18T04:40:00Z",
      why: "Complaint replies: the care lead approves",
      approver_label: "Care lead",
      target: target("emailAgent.reply", { replyId: RIVERSIDE_REPLY_ID }),
      content_hash: hashOf("c0a1"),
    },
    { detail: "Customer details masked", allowed_actions: none },
  ),
  approvalItem(
    {
      id: "019a8d23-4d5e-7f60-8172-8d9e0f1a2b34",
      subject_type: "note",
      title: "NR_0388_1 RRC setup · the note on its drop",
      label: "NR_0388_1 RRC setup",
      requested_at: "2026-11-18T03:40:00Z",
      why: "Notes on major issues: the assigned reviewer",
      approver_label: "RAN optimisation",
      target: issue("019a8c3f-6a23-7c51-9d2f-3e8a5b7c9f12"),
      content_hash: hashOf("c0a2"),
    },
    {
      severity: "major",
      number_check: { matched: 4, total: 5, held_back: 1 },
      allowed_actions: none,
    },
  ),
  approvalItem(
    {
      id: "019a8d24-5e6f-7071-8283-9e0f1a2b3c45",
      subject_type: "note",
      title: "NR_0415_1 DL throughput · the note on its fall",
      label: "NR_0415_1 DL throughput",
      requested_at: "2026-11-18T03:35:00Z",
      why: "Notes on critical issues: the assigned reviewer",
      approver_label: "Transport team",
      target: issue("019a8c40-7b34-7d62-8e30-4f9b6c8d0a23"),
      content_hash: hashOf("c0a3"),
    },
    { severity: "critical", detail: "Episode R-12", allowed_actions: none },
  ),
  approvalItem(
    {
      id: "019a8d25-6f70-7182-8394-0f1a2b3c4d56",
      subject_type: "ticket",
      title: "Ring R-12 transport · P1 ticket",
      label: "ring R-12 transport",
      requested_at: "2026-11-18T05:10:00Z",
      why: "P1 tickets: a named approver",
      approver_label: "NOC duty manager",
      target: target("emailAgent.emailRun", {
        emailId: "019a8d10-2c3d-7e4f-8a5b-6c7d8e9f0a12",
      }),
      content_hash: hashOf("c0a4"),
    },
    { detail: "23 cells affected", allowed_actions: none },
  ),
  approvalItem(
    {
      id: "019a8d26-7071-7293-84a5-1a2b3c4d5e67",
      subject_type: "change_draft",
      title: "NR_0412_2 sleep mode · change draft",
      label: "NR_0412_2 sleep mode",
      requested_at: "2026-11-18T05:20:00Z",
      why: "Network changes: the change board",
      approver_label: "Change board",
      target: target("changes.proposal", {
        proposalId: "019a8d27-8172-73a4-95b6-2b3c4d5e6f78",
      }),
      content_hash: hashOf("c0a5"),
    },
    { detail: "From the energy-saving advisor", allowed_actions: none },
  ),
];

const decided = (
  at: string,
  by: { id: string; name: string },
  extra: Partial<Approval> = {},
): Partial<Approval> => ({
  status: "decided",
  decision: "approved",
  decided_by: by,
  decided_at: at,
  allowed_actions: none,
  ...extra,
});

const TRANSPORT = {
  id: "019a6e90-1111-7a11-8b11-111111111111",
  name: "Transport team",
};
const RAN = {
  id: "019a6e91-2222-7b22-8c22-222222222222",
  name: "RAN optimisation",
};
export const YOU = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};

const decidedNote = (id: string, label: string, at: string, extra = {}) =>
  approvalItem(
    {
      id,
      subject_type: "note",
      title: `${label} · the note`,
      label,
      requested_at: "2026-11-18T03:30:00Z",
      why: "Notes on critical issues: the assigned reviewer approves",
      approver_label: "Transport team",
      target: issue(id.replace("019a8d3", "019a8c4")),
      content_hash: hashOf(id.slice(-4)),
    },
    decided(at, TRANSPORT, extra),
  );

export const decidedToday: Approval[] = [
  decidedNote(
    "019a8d30-8283-74b5-96c7-3c4d5e6f7089",
    "NR_0412_1 PSCell change",
    "2026-11-18T05:02:00Z",
  ),
  decidedNote(
    "019a8d31-9394-75c6-97d8-4d5e6f708192",
    "NR_0413_3 SgNB addition",
    "2026-11-18T04:58:00Z",
  ),
  approvalItem(
    {
      id: "019a8d32-a4a5-76d7-98e9-5e6f708192a3",
      subject_type: "reply",
      title: "South region analysis request · reply",
      label: "South region analysis request",
      requested_at: "2026-11-18T04:20:00Z",
      why: "Analysis replies: a reviewer approves first",
      approver_label: "Muhammad Aziz",
      target: target("emailAgent.reply", { replyId: SOUTH_REPLY_ID }),
      content_hash: hashOf("d0b3"),
    },
    decided("2026-11-18T04:41:00Z", YOU, { sent_at: "2026-11-18T04:41:00Z" }),
  ),
  decidedNote(
    "019a8d33-b5b6-77e8-99fa-6f708192a3b4",
    "NR_0233_1 call setup",
    "2026-11-18T04:20:00Z",
    {
      decision: "rejected",
      decided_by: RAN,
      reason_label: "cause is wrong",
    },
  ),
];
// Mock only: the board's five items waiting for others and four decided today, in the board's order (E7-Q9).
