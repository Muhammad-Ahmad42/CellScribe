import {
  approvalOutcomeValues,
  approvalStateValues,
  type components,
  emailTypeValues,
  replyDeliveryStatusValues,
  replyKindValues,
  replyStepKindValues,
  replyStepStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { replyDraftSchema, replyMessageSchema } from "./reply-parts-schema";

export type Reply = components["schemas"]["Reply"];
export type ReplyStep = components["schemas"]["ReplyStep"];
export type ReplyFigure = components["schemas"]["ReplyFigure"];
export type ReplyApproval = components["schemas"]["ReplyApproval"];
export type TextBlock = components["schemas"]["TextBlock"];
export type Segment = components["schemas"]["Segment"];
export type ApprovalDecision = components["schemas"]["ApprovalDecision"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const factId = () => z.string().check(z.regex(/^[a-z_]+\.[A-Za-z0-9_-]+$/));
const recipient = z.object({ label: text(), external: z.boolean() });

const approvalSchema = z.object({
  id: z.uuid(),
  status: z.enum(approvalStateValues),
  decision: z.nullable(z.enum(approvalOutcomeValues)),
  requested_at: instant(),
  decided_by: z.nullable(z.object({ id: z.uuid(), name: text() })),
  decided_at: z.nullable(instant()),
  reason_label: z.nullable(text()),
  content_hash: text(),
  rule_label: text(),
  approver_label: text(),
  waiting_for_you: z.boolean(),
});

export const replySchema = z.object({
  id: z.uuid(),
  kind: z.enum(replyKindValues),
  version: z.int().check(z.gte(1)),
  title: text(),
  thread_label: text(),
  email_type: z.enum(emailTypeValues),
  type_confidence_pct: z.int().check(z.gte(0), z.lte(100)),
  email_id: z.uuid(),
  care_agent: z.nullable(text()),
  message: replyMessageSchema,
  draft: replyDraftSchema,
  recipients: z.object({
    from_label: text(),
    to: z.array(recipient).check(z.minLength(1)),
    cc: z.array(recipient),
  }),
  approval: z.nullable(approvalSchema),
  delivery: z.object({
    status: z.enum(replyDeliveryStatusValues),
    sent_at: z.nullable(instant()),
    attempts: z.int().check(z.gte(0)),
  }),
  steps: z.array(
    z.object({
      kind: z.enum(replyStepKindValues),
      state: z.enum(replyStepStateValues),
      at: z.nullable(instant()),
      by_name: z.nullable(text()),
      by_you: z.boolean(),
      line: z.nullable(text()),
    }),
  ),
  figures: z.array(
    z.object({
      fact_id: factId(),
      label: text(),
      value: z.nullable(z.number()),
      unit: text(),
      sources: z
        .array(z.object({ fact_id: factId(), label: text() }))
        .check(z.minLength(1)),
      no_cause: z.boolean(),
    }),
  ),
  partial: z.nullable(
    z.object({
      files_loaded: z.int().check(z.gte(0)),
      files_expected: z.int().check(z.gte(1)),
      load_id: z.uuid(),
      day: z.iso.date(),
    }),
  ),
  allowed_actions: z.array(z.enum(["approve", "reject", "edit"])),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
});
// The reply read (F5 §6; 0010 · F5-Q3) as the contract types it, with the Zod schema the live service parses it with.
