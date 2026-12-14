import {
  type components,
  emailStateValues,
  emailTypeValues,
  holdReasonValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type EmailListItem = components["schemas"]["EmailListItem"];
export type EmailPage = components["schemas"]["EmailPage"];
export type EmailState = components["schemas"]["EmailState"];
export type EmailType = components["schemas"]["EmailType"];
export type EmailStateDetail = components["schemas"]["EmailStateDetail"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });

export const DETAIL_CODES = [
  "on_its_own",
  "after_approval",
  "delivery_failed",
  "step_failed",
  "limit_reached",
  "needs_attention",
  "type_rule",
  "observe_level",
  "reply_rejected",
  "approval_expired",
  "low_confidence",
  "no_answer",
  "loop_guard",
] as const;

export const DETAIL_STEPS = [
  "received",
  "gating",
  "classifying",
  "extracting",
  "planning",
  "running_tools",
  "waiting_for_analysis",
  "drafting",
  "checking",
  "releasing",
  "sending",
] as const;

export const senderSchema = z.object({
  name: z.nullable(text()),
  address: z.string().check(z.minLength(3), z.maxLength(320)),
});

export const stateDetailSchema = z.object({
  code: z.nullable(z.enum(DETAIL_CODES)),
  step: z.nullable(z.enum(DETAIL_STEPS)),
  hold_reason: z.nullable(z.enum(holdReasonValues)),
  at: z.nullable(instant()),
  approver_label: z.nullable(text()),
  waiting_since: z.nullable(instant()),
  waiting_for_you: z.boolean(),
  released_by_name: z.nullable(text()),
});

const listItemSchema = z.object({
  id: z.uuid(),
  thread_id: z.uuid(),
  received_at: instant(),
  sender: senderSchema,
  subject: z.string(),
  email_type: z.enum(emailTypeValues),
  confidence: z.nullable(
    z.object({ word: text(), pct: z.int().check(z.gte(0), z.lte(100)) }),
  ),
  unclassified_reason: z.nullable(z.enum(["not_yet", "held_at_gate"])),
  attachment_count: z.int().check(z.gte(0)),
  state: z.enum(emailStateValues),
  state_detail: stateDetailSchema,
});

export const emailPageSchema = z.object({
  data: z.array(listItemSchema),
  next_cursor: z.nullable(text()),
});
// The Zod schema of listEmails' answer (F2 §6): one page of emails, newest first, with the cursor of the next page.
