import * as z from "@/lib/zod";

import {
  day,
  id,
  instant,
  maybeId,
  maybeNumber,
  maybeText,
  noteStateSchema,
  partMetaSchema,
  severityCountsSchema,
  severitySchema,
  sparkSchema,
  withheldActionSchema,
} from "./common-schemas";

const causeActions = z.array(z.enum(["accept", "reject"]));

export const likelyCauseSchema = z.object({
  code: z.string(),
  family: z.string(),
  name: z.string(),
  confidence_pct: z.number(),
  confidence_word: z.string(),
  allowed_actions: causeActions,
  withheld_actions: z.array(withheldActionSchema),
});

export const issueRowSchema = z.object({
  id,
  rank: z.number(),
  cell_name: z.string(),
  episode_name: maybeText,
  kpi_name: z.string(),
  unit: z.string(),
  value: maybeNumber,
  normal: maybeNumber,
  missing_reason: maybeText,
  impact_count: maybeNumber,
  impact_unit: z.nullable(z.enum(["failed", "users", "drops"])),
  likely_cause: z.nullable(likelyCauseSchema),
  severity: severitySchema,
  trend: sparkSchema,
  note: z.nullable(
    z.object({
      state: noteStateSchema,
      none_reason: z.nullable(z.enum(["not_enough_data", "minor"])),
      approver_name: maybeText,
      waiting_for_you: z.boolean(),
      figure_held: z.boolean(),
    }),
  ),
});

export const issuePageSchema = z.object({
  checked_at: instant,
  data: z.array(issueRowSchema),
  next_cursor: maybeText,
  day: z.nullable(day),
  run_id: maybeId,
  cell_count: z.number(),
  counts: severityCountsSchema,
  group: z.nullable(z.object({ id, name: z.string() })),
  note_part: partMetaSchema,
});

export { causeActions };
// The Zod shape of GET /issues (D1's Top issues, E6's table): ranked rows with cause, trend and note state, and the page's counts.
