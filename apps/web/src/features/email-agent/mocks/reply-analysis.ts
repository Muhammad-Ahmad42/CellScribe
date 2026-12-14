import type { Reply, TextBlock } from "../schemas/reply-schema";
import { regulatorDesk } from "./reply-regulator";
import { sentAt, waitingSteps } from "./reply-states";

export const SOUTH_REPLY_ID = "019a8d21-2b3c-7d4e-8f50-6b7c8d9e0f12";

const DRAFTED = "2026-11-18T04:15:00Z";
const REQUESTED = "2026-11-18T04:20:00Z";
const RULE = "Analysis replies: a reviewer approves first";
const SUBJECT = "South region: analysis of 17 Nov";

const paragraph = (text: string): TextBlock => ({
  kind: "paragraph",
  segments: [{ text }],
});

export const analysisHeld: Reply = {
  ...regulatorDesk,
  id: SOUTH_REPLY_ID,
  kind: "reply",
  title: "Reply to the South region analysis request",
  thread_label: "South region analysis request",
  email_type: "analysis_request",
  type_confidence_pct: 94,
  email_id: "019a8d1f-4e5f-7061-8c7d-8e9fa0b1c2d3",
  message: {
    ...regulatorDesk.message,
    sender_name: "South Operations",
    sender_address: "south.operations@operator.example",
    received_at: "2026-11-18T04:02:00Z",
    subject: SUBJECT,
    body: {
      format: "text",
      content: "Please run the analysis of 17 Nov for the South region.",
    },
  },
  draft: {
    ...regulatorDesk.draft,
    subject: `Re: ${SUBJECT}`,
    attachments: [{ name: "South_17_Nov_analysis.pdf" }],
    body: [
      paragraph("Hello South operations team,"),
      paragraph("The analysis of 17 Nov for the South region is attached."),
    ],
    written_at: DRAFTED,
    number_check: { matched: 0, total: 0, mismatches: [] },
  },
  recipients: {
    from_label: "North operations mailbox",
    to: [{ label: "South region operations team", external: false }],
    cc: [],
  },
  approval: regulatorDesk.approval && {
    ...regulatorDesk.approval,
    id: "019a8d32-a4a5-76d7-98e9-5e6f708192a3",
    requested_at: REQUESTED,
    content_hash:
      "sha256:e6fa4e1fb2b9ce28117253ecb341aaa742e3d94933da885aa68a446c910bc575",
    rule_label: RULE,
    approver_label: "Muhammad Aziz",
  },
  steps: waitingSteps(DRAFTED, REQUESTED, RULE),
  figures: [],
};

export const southRegion: Reply = sentAt(analysisHeld, "2026-11-18T04:41:00Z");
// Mock only: the South region's analysis reply, held for a reviewer and then sent at 07:41 as E7 lists it, with no figure in its text.
