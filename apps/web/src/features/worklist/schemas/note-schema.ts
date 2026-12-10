import * as z from "@/lib/zod";

import {
  id,
  instant,
  maybeId,
  maybeNumber,
  maybeText,
  noteStateSchema,
  numberCheckSchema,
  numberCheckSummarySchema,
  personRefSchema,
  segmentSchema,
  withheldActionSchema,
} from "./common-schemas";

const noteApprovalSchema = z.object({
  id,
  status: z.enum(["pending", "decided", "expired"]),
  approver_name: z.string(),
  waiting_for_you: z.boolean(),
  requested_at: instant,
  content_hash: z.string(),
  decision: z.nullable(z.enum(["approved", "edited", "rejected"])),
  decided_by: z.nullable(personRefSchema),
  decided_at: z.nullable(instant),
  reason_label: maybeText,
});

export const noteSchema = z.object({
  id,
  issue_id: id,
  version: z.number(),
  state: noteStateSchema,
  none_reason: z.nullable(z.enum(["not_enough_data", "minor"])),
  body: z.array(segmentSchema),
  written_by: z.object({
    kind: z.enum(["model", "person"]),
    name: z.string(),
    user_id: maybeId,
  }),
  written_at: instant,
  number_check: numberCheckSchema,
  data_used: z.array(z.string()),
  not_checked: z.array(z.string()),
  fallback: z.nullable(
    z.object({
      sentence: z.string(),
      facts: z.array(
        z.object({
          label: z.string(),
          value: maybeNumber,
          unit: z.string(),
          fact_id: z.string(),
        }),
      ),
    }),
  ),
  approval: z.nullable(noteApprovalSchema),
  actions: z.array(
    z.object({
      id,
      title: z.string(),
      owner: z.string(),
      reference: maybeText,
      selected: z.boolean(),
      allowed: z.boolean(),
      reason: maybeText,
    }),
  ),
  allowed_actions: z.array(
    z.enum(["edit", "approve", "reject", "select_actions"]),
  ),
  withheld_actions: z.array(withheldActionSchema),
});

export const notePageSchema = z.object({
  checked_at: instant,
  data: z.array(
    z.object({
      id,
      issue_id: id,
      cell_name: z.string(),
      kpi_short_name: z.string(),
      number_check: numberCheckSummarySchema,
      approver_name: z.string(),
      waiting_for_you: z.boolean(),
      requested_at: instant,
    }),
  ),
  next_cursor: maybeText,
});
// The Zod shapes of GET /notes/{noteId} (D4's note, its check, approval and actions) and GET /notes (E6's waiting notes).
