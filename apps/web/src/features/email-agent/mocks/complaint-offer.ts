import type { OfferedApproval } from "@/lib/approvals/mocks/requested-approvals";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type { Complaint } from "../schemas/complaint-schema";
import { failComplaint } from "./complaints-problems";

export function offeredFor(
  sent: Complaint,
  id: string,
  at: string,
): OfferedApproval {
  const draft = sent.draft ?? failComplaint("notFound");
  return {
    id,
    subject_type: "complaint_reply",
    title: `${sent.label} · reply to a complaint`,
    label: sent.label,
    requested_at: at,
    why: "Complaint replies: the care lead approves",
    approver_label: "Care lead",
    target: {
      nav_id: "emailAgent.reply",
      params: { workspaceId: NORTH.id, replyId: draft.reply_id },
      query: { from: "approvals" },
    },
    content_hash: draft.content_hash,
    detail: "Customer details masked",
  };
}
// Mock only: the E7 item a complaint's send for approval offers, so it shows under Waiting for others (P222).
