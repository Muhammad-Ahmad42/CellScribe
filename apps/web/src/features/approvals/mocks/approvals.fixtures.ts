import type { Count } from "@/lib/counts";

import type { Approval, ApprovalsSummary } from "../schemas/approval-schema";
import {
  noteOnNr04122,
  regulatorDeskReply,
  week46Pack,
} from "./approval-items";
import { waitingForYouLong } from "./approval-long-list";
import { decidedToday, waitingForOthers } from "./approval-others";

export const CHECKED_AT = "2026-11-18T05:40:00Z";

const counts = {
  waitingCount: { count: 3 },
  waitingCountNone: { count: 0 },
  waitingCountMany: { count: 120 },
} satisfies Record<string, Count>;

const approveNotAllowed: Approval[] = [
  noteOnNr04122,
  regulatorDeskReply,
  {
    ...week46Pack,
    allowed_actions: ["reject"],
    withheld_actions: [
      {
        action: "approve",
        code: "missing_capability",
        reason: "Managers approve compliance packs",
        required_roles: ["Manager"],
      },
    ],
  },
];

const summary: ApprovalsSummary = {
  checked_at: CHECKED_AT,
  waiting_for_you: 3,
  waiting_for_others: 5,
  decided_today: 4,
  by_type: [
    { subject_type: "note", count: 1 },
    { subject_type: "reply", count: 0 },
    { subject_type: "complaint_reply", count: 0 },
    { subject_type: "external_reply", count: 1 },
    { subject_type: "compliance_pack", count: 1 },
  ],
};

export const approvalsFixtures = {
  ...counts,
  summary,
  waitingForYou: [noteOnNr04122, regulatorDeskReply, week46Pack],
  waitingForOthers,
  decidedToday,
  waitingForYouLong,
  approveNotAllowed,
};

export const countFixtures = counts;
// The approvals fixtures (C1 §6, E7 §6, D1 §6): the counts, the summary, the board's three tabs, 80 waiting notes, and an approve withheld.
