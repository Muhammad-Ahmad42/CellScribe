import type { ApprovalRules } from "../schemas/approval-schema";

type Rule = ApprovalRules["rules"][number];

const rule = (
  subject_type: Rule["subject_type"],
  label: string,
  approver_label: string | null,
): Rule => ({ subject_type, label, approver_label });

const NORTH_RULES: Rule[] = [
  rule("reply", "Routine internal replies", null),
  rule("note", "Notes on critical and major issues", "Assigned reviewer"),
  rule("complaint_reply", "Complaint replies", "Care lead"),
  rule("external_reply", "External replies", "A manager"),
  rule("compliance_pack", "Compliance packs", "A manager"),
  rule("ticket", "P1 tickets", "NOC duty manager"),
  rule("change_draft", "Network changes", "Change board"),
];

export const approvalRulesFixtures = {
  northRegion: { autonomy: "advise", rules: NORTH_RULES },
  observe: { autonomy: "observe", rules: NORTH_RULES },
  actWithApproval: { autonomy: "act_with_approval", rules: NORTH_RULES },
  reviewerFirst: {
    autonomy: "advise",
    rules: NORTH_RULES.map((each) =>
      each.subject_type === "reply"
        ? rule("reply", "Analysis replies", "A reviewer approves first")
        : each,
    ),
  },
  nobodyNamed: {
    autonomy: "advise",
    rules: NORTH_RULES.map((each) =>
      each.subject_type === "complaint_reply"
        ? rule("complaint_reply", "Complaint replies", "A manager")
        : each,
    ),
  },
} satisfies Record<string, ApprovalRules>;

export type ApprovalRulesFixture = keyof typeof approvalRulesFixtures;
// Mock only: who approves what in North region (E7 §6): the board's seven rows on Advise, and the level and approver variants.
