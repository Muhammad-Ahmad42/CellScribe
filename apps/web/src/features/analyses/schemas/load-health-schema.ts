import {
  type components,
  fileStepValues,
  loadAllowed_actionsValues,
  loadFileStateValues,
  loadStateValues,
  rejectedRowReasonCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { loadRunSchema } from "./load-schema";
import {
  clockTimeSchema,
  countSchema,
  daySchema,
  instantSchema,
  partialMarkSchema,
  textSchema,
} from "./marks-schema";
import { missingReasonSchema, withheldActionSchema } from "./run-parts-schema";

export type LoadHealth = components["schemas"]["Load"];
export type LoadFile = components["schemas"]["LoadFile"];
export type LoadFigures = components["schemas"]["LoadFigures"];
export type LoadCell = components["schemas"]["LoadCell"];
export type LoadCellPage = components["schemas"]["LoadCellPage"];
export type RejectPage = components["schemas"]["RejectPage"];
export type RejectedRow = components["schemas"]["RejectedRow"];

const nullable = {
  count: z.nullable(countSchema),
  instant: z.nullable(instantSchema),
  id: z.nullable(z.uuid()),
  score: z.nullable(z.int().check(z.gte(0), z.lte(100))),
  share: z.nullable(z.number().check(z.gte(0), z.lte(1))),
};

const loadFileSchema = z.object({
  load_id: nullable.id,
  file_id: nullable.id,
  file_name: textSchema,
  via: z.nullable(z.enum(["upload", "mailbox"])),
  received_at: nullable.instant,
  usual_at: z.nullable(clockTimeSchema),
  expected_by: nullable.instant,
  rows_read: nullable.count,
  rows_rejected: nullable.count,
  slash_zero: nullable.count,
  nil: nullable.count,
  health_score: nullable.score,
  state: z.enum(loadFileStateValues),
  step: z.nullable(z.enum(fileStepValues)),
  replaced_at: nullable.instant,
  replaced_by_name: z.nullable(textSchema),
  duplicate_of: z.nullable(
    z.object({ load_id: z.uuid(), loaded_at: instantSchema }),
  ),
});

const rejectedRowSchema = z.object({
  row: z.int().check(z.gte(1)),
  column: textSchema,
  reason: z.object({
    code: z.enum(rejectedRowReasonCodeValues),
    text: textSchema,
  }),
});

export const rejectPageSchema = z.object({
  load_id: z.uuid(),
  file_name: textSchema,
  total: countSchema,
  data: z.array(rejectedRowSchema),
  next_cursor: z.nullable(textSchema),
});

const loadCellSchema = z.object({
  cell_id: z.int().check(z.gte(1)),
  name: textSchema,
  days_expected: countSchema,
  days_reported: countSchema,
  missing_days: countSchema,
  outage_days: countSchema,
  slash_zero: countSchema,
  nil: countSchema,
});

export const loadCellPageSchema = z.object({
  data: z.array(loadCellSchema),
  next_cursor: z.nullable(textSchema),
});

export const loadHealthSchema = z.object({
  checked_at: instantSchema,
  id: z.uuid(),
  state: z.enum(loadStateValues),
  superseded_by: nullable.id,
  period: z.object({ first_day: daySchema, last_day: daySchema }),
  health_score: nullable.score,
  health_missing: z.nullable(missingReasonSchema),
  health_threshold: nullable.score,
  cells: z.object({
    expected: z.nullable(countSchema),
    reported: countSchema,
  }),
  figures: z.object({
    slash_zero_share: nullable.share,
    nil_share: nullable.share,
    outage_share: nullable.share,
    missing_cell_days: nullable.count,
    late_files: nullable.count,
    duplicates_refused: nullable.count,
  }),
  partial: z.nullable(partialMarkSchema),
  files: z.array(loadFileSchema),
  rejects: z.nullable(rejectPageSchema),
  run: z.nullable(loadRunSchema),
  allowed_actions: z.array(z.enum(loadAllowed_actionsValues)),
  withheld_actions: z.array(withheldActionSchema),
});
// The Zod schemas of E4's answers (E4 §6): the load, a page of cells with findings, a page of rejected rows.
