import {
  approvalOutcomeValues,
  approvalStateValues,
  type components,
  complaintApprovalAllowed_actionsValues,
  complaintCellResultValues,
  complaintListItemAllowed_actionsValues,
  complaintPlaceMethodValues,
  complaintStateValues,
  complaintStepValues,
  complaintVerdictValues,
  replyStepKindValues,
  replyStepStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { gateCheckSchema, replyDraftSchema } from "./reply-parts-schema";

export type Complaint = components["schemas"]["Complaint"];
export type ComplaintListItem = components["schemas"]["ComplaintListItem"];
export type ComplaintPage = components["schemas"]["ComplaintPage"];
export type ComplaintCell = components["schemas"]["ComplaintCell"];
export type ComplaintApproval = components["schemas"]["ComplaintApproval"];
export type ComplaintDraft = components["schemas"]["ComplaintDraft"];
export type ComplaintState = Complaint["state"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const day = () => z.iso.date();
const person = () => z.object({ id: z.uuid(), name: text() });

const listItemShape = {
  id: z.uuid(),
  email_id: z.uuid(),
  label: text(),
  state: z.enum(complaintStateValues),
  step: z.nullable(z.enum(complaintStepValues)),
  received_at: instant(),
  forwarded_by: z.object({
    name: z.nullable(text()),
    address: z.string().check(z.minLength(3), z.maxLength(320)),
  }),
  assignee: z.nullable(person()),
  verdict: z.nullable(z.enum(complaintVerdictValues)),
  allowed_actions: z.array(z.enum(complaintListItemAllowed_actionsValues)),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
};

const stale = () =>
  z.nullable(
    z.object({ last_file_at: instant(), usual_at: z.nullable(z.string()) }),
  );

export const complaintPageSchema = z.object({
  scope: z.enum(["assigned", "all"]),
  total: z.int().check(z.gte(0)),
  approver_label: text(),
  rule_label: text(),
  data: z.array(z.object(listItemShape)),
  next_cursor: z.nullable(text()),
  stale: stale(),
});

const figure = z.object({
  kpi_name: text(),
  day: day(),
  value: z.nullable(z.number()),
  normal: z.nullable(z.number()),
  unit: text(),
});

const cell = z.object({
  id: z.int().check(z.gte(1)),
  name: text(),
  site_label: text(),
  result: z.enum(complaintCellResultValues),
  result_label: text(),
  figures: z.optional(z.array(figure)),
});

const approval = z.object({
  id: z.uuid(),
  status: z.enum(approvalStateValues),
  requested_at: instant(),
  requested_by: z.nullable(person()),
  decided_by: z.nullable(person()),
  decided_at: z.nullable(instant()),
  decision: z.nullable(z.enum(approvalOutcomeValues)),
  reason_label: z.nullable(text()),
  allowed_actions: z.array(z.enum(complaintApprovalAllowed_actionsValues)),
});

export const complaintApprovalSchema = approval;

const draft = z.object({
  ...replyDraftSchema.shape,
  reply_id: z.uuid(),
  version: z.int().check(z.gte(1)),
  to_label: text(),
  content_hash: text(),
});

const step = z.object({
  kind: z.enum(replyStepKindValues),
  state: z.enum(replyStepStateValues),
  at: z.nullable(instant()),
  by_name: z.nullable(text()),
  by_you: z.boolean(),
  line: z.nullable(text()),
});

export const complaintSchema = z.object({
  ...listItemShape,
  message: z.object({
    subject: z.string(),
    text: z.string().check(z.maxLength(20000)),
    attachment_count: z.int().check(z.gte(0)),
    gate_checks: z.array(gateCheckSchema),
  }),
  type_confidence_pct: z.int().check(z.gte(0), z.lte(100)),
  place: z.object({
    text: text(),
    method: z.enum(complaintPlaceMethodValues),
  }),
  window: z.object({
    from_day: day(),
    to_day: day(),
    time_of_day: z.nullable(text()),
  }),
  coverage: z.object({
    days_checked: z.array(day()),
    days_missing: z.array(day()),
  }),
  cells: z.array(cell),
  outage_check: z.object({
    source: z.literal("kpi_files"),
    result_label: text(),
  }),
  findings: z.object({
    summary: z.nullable(text()),
    not_enough_data: z.nullable(text()),
  }),
  draft: z.nullable(draft),
  approval: z.nullable(approval),
  steps: z.array(step),
  sent_at: z.nullable(instant()),
  partial: z.nullable(
    z.object({
      files_loaded: z.int().check(z.gte(0)),
      files_expected: z.int().check(z.gte(1)),
      load_id: z.uuid(),
    }),
  ),
  stale: stale(),
});
// The complaint reads (F8 §6) as the contract types them, with the Zod schemas the live service parses them with.
