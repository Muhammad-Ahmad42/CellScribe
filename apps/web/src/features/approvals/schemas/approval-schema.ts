import {
  approvalOutcomeValues,
  approvalRulesAutonomyValues,
  approvalStateValues,
  approvalSubjectTypeValues,
  type components,
  severityValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Approval = components["schemas"]["Approval"];
export type ApprovalPage = components["schemas"]["ApprovalPage"];
export type ApprovalsSummary = components["schemas"]["ApprovalsSummary"];
export type ApprovalRules = components["schemas"]["ApprovalRules"];
export type ApprovalSubjectType = components["schemas"]["ApprovalSubjectType"];
export type ApprovalDecision = components["schemas"]["ApprovalDecision"];
export type WithheldAction = components["schemas"]["WithheldAction"];
export type Autonomy = ApprovalRules["autonomy"];

export const APPROVAL_VIEWS = [
  "waiting_for_you",
  "waiting_for_others",
  "decided_today",
] as const;
export type ApprovalView = (typeof APPROVAL_VIEWS)[number];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const count = () => z.int().check(z.gte(0));
const strings = z.record(z.string(), z.string());

export const withheldActionSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const approvalSchema = z.object({
  id: z.uuid(),
  subject_type: z.enum(approvalSubjectTypeValues),
  title: text(),
  label: text(),
  severity: z.nullable(z.enum(severityValues)),
  number_check: z.nullable(
    z.object({ matched: count(), total: count(), held_back: count() }),
  ),
  detail: z.nullable(text()),
  built_at: z.nullable(instant()),
  requested_at: instant(),
  why: text(),
  approver_label: text(),
  allowed_actions: z.array(z.enum(["approve", "reject"])),
  withheld_actions: z.array(withheldActionSchema),
  target: z.object({
    nav_id: text(),
    params: strings,
    query: z.optional(strings),
  }),
  content_hash: text(),
  status: z.enum(approvalStateValues),
  decision: z.nullable(z.enum(approvalOutcomeValues)),
  decided_by: z.nullable(z.object({ id: z.uuid(), name: text() })),
  decided_at: z.nullable(instant()),
  reason_label: z.nullable(text()),
  sent_at: z.nullable(instant()),
});

export const approvalPageSchema = z.object({
  checked_at: instant(),
  data: z.array(approvalSchema),
  next_cursor: z.nullable(text()),
});

export const approvalsSummarySchema = z.object({
  checked_at: instant(),
  waiting_for_you: count(),
  waiting_for_others: count(),
  decided_today: count(),
  by_type: z.array(
    z.object({
      subject_type: z.enum(approvalSubjectTypeValues),
      count: count(),
    }),
  ),
});

export const approvalRulesSchema = z.object({
  autonomy: z.enum(approvalRulesAutonomyValues),
  rules: z.array(
    z.object({
      subject_type: z.enum(approvalSubjectTypeValues),
      label: text(),
      approver_label: z.nullable(text()),
    }),
  ),
});
// The approvals read shapes (E7 §6) as the contract types them, with the Zod schemas the live services parse answers with.
