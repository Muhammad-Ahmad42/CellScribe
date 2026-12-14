import { mockContentHash } from "@/lib/mock";

import type { Approval } from "../schemas/approval-schema";

export const NORTH_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
export const REGULATOR_REPLY_ID = "019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04";
export const RIVERSIDE_REPLY_ID = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
export const SOUTH_REPLY_ID = "019a8d21-2b3c-7d4e-8f50-6b7c8d9e0f12";
export const NOTE_ISSUE_ID = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";

type Defaults = Pick<
  Approval,
  | "severity"
  | "number_check"
  | "detail"
  | "built_at"
  | "allowed_actions"
  | "withheld_actions"
  | "status"
  | "decision"
  | "decided_by"
  | "decided_at"
  | "reason_label"
  | "sent_at"
>;

const PENDING: Defaults = {
  severity: null,
  number_check: null,
  detail: null,
  built_at: null,
  allowed_actions: ["approve", "reject"],
  withheld_actions: [],
  status: "pending",
  decision: null,
  decided_by: null,
  decided_at: null,
  reason_label: null,
  sent_at: null,
};

type Required = Pick<
  Approval,
  | "id"
  | "subject_type"
  | "title"
  | "label"
  | "requested_at"
  | "why"
  | "approver_label"
  | "target"
  | "content_hash"
>;

export function approvalItem(
  required: Required,
  extra: Partial<Approval> = {},
): Approval {
  return { ...PENDING, ...required, ...extra };
}

export const target = (
  nav_id: string,
  params: Record<string, string>,
  query: Record<string, string> = {},
): Approval["target"] => ({
  nav_id,
  params: { workspaceId: NORTH_ID, ...params },
  query: { from: "approvals", ...query },
});

export const hashOf = (seed: string) => mockContentHash(seed);

export const noteOnNr04122 = approvalItem(
  {
    id: "019a8c42-8c33-7d44-9e55-af66b077c802",
    subject_type: "note",
    title: "NR_0412_2 · PSCell change success fell to 51.5%",
    label: "NR_0412_2",
    requested_at: "2026-11-18T03:40:00Z",
    why: "Notes on critical issues: the assigned reviewer approves",
    approver_label: "Muhammad Aziz",
    target: target("worklist.issue", { issueId: NOTE_ISSUE_ID }),
    content_hash:
      "sha256:4914e23374bb211e3dca0df7636fefffc7fedd94f1340ae81c7d6c07b7113e9b",
  },
  {
    severity: "critical",
    number_check: { matched: 5, total: 5, held_back: 0 },
  },
);

export const regulatorDeskReply = approvalItem(
  {
    id: "019a8d13-5b6c-7d7e-8f80-a1b2c3d4e5f5",
    subject_type: "external_reply",
    title: "Regulator desk · weekly availability, North region",
    label: "regulator desk",
    requested_at: "2026-11-18T05:00:00Z",
    why: "External replies: a manager approves",
    approver_label: "A manager",
    target: target("emailAgent.reply", { replyId: REGULATOR_REPLY_ID }),
    content_hash:
      "sha256:b04f77f605ec755626a28950534d2454de23e2e559468ae5017c03df5ed67385",
  },
  { number_check: { matched: 6, total: 6, held_back: 0 } },
);

export const week46Pack = approvalItem(
  {
    id: "019a8d15-6c7d-7e8f-90a1-b2c3d4e5f607",
    subject_type: "compliance_pack",
    title: "Week 46 · availability and call drops for the regulator",
    label: "week 46",
    requested_at: "2026-11-18T05:25:00Z",
    why: "Compliance packs: a manager approves before release",
    approver_label: "A manager",
    target: target(
      "reports.compliancePacks",
      {},
      { pack: "019a8d16-7d8e-7f90-a1b2-c3d4e5f60718" },
    ),
    content_hash:
      "sha256:44810829c71943396b1e766e276e4d519d46ad68ab98b462973a435e155299b4",
  },
  { detail: "12 tables", built_at: "2026-11-18T03:45:00Z" },
);
// Mock only: the approval item builder and the three items waiting for the Manager on the E7 board, with the contract example's IDs.
