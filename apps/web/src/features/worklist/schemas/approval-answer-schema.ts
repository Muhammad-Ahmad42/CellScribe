import { approvalSubjectTypeValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  id,
  instant,
  maybeText,
  numberCheckSummarySchema,
  personRefSchema,
  severitySchema,
  withheldActionSchema,
} from "./common-schemas";

export const approvalAnswerSchema = z.object({
  id,
  subject_type: z.enum(approvalSubjectTypeValues),
  title: z.string(),
  label: z.string(),
  severity: z.nullable(severitySchema),
  number_check: z.nullable(numberCheckSummarySchema),
  detail: maybeText,
  built_at: z.nullable(instant),
  requested_at: instant,
  why: z.string(),
  approver_label: z.string(),
  allowed_actions: z.array(z.enum(["approve", "reject"])),
  withheld_actions: z.array(withheldActionSchema),
  target: z.object({
    nav_id: z.string(),
    params: z.record(z.string(), z.string()),
    query: z.optional(z.record(z.string(), z.string())),
  }),
  content_hash: z.string(),
  status: z.enum(["pending", "decided", "expired"]),
  decision: z.nullable(z.enum(["approved", "edited", "rejected"])),
  decided_by: z.nullable(personRefSchema),
  decided_at: z.nullable(instant),
  reason_label: maybeText,
  sent_at: z.nullable(instant),
});
// The Zod shape of a decision's answer (POST /approvals/{id}/decision): the decided approval with its short reason label.
