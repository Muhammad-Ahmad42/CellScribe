import {
  type components,
  healthPartMetaStatusValues,
  runAllowed_actionsValues,
  runKindValues,
  runStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  countSchema,
  daySchema,
  instantSchema,
  partialMarkSchema,
  severityCountsSchema,
  staleMarkSchema,
  textSchema,
} from "./marks-schema";
import {
  runFileSchema,
  runScopeSchema,
  runStepSchema,
  runTriggerSchema,
  withheldActionSchema,
} from "./run-parts-schema";

export type Run = components["schemas"]["Run"];
export type RunSummary = components["schemas"]["RunSummary"];
export type NoteCounts = components["schemas"]["NoteCounts"];
export type FigureCounts = components["schemas"]["FigureCounts"];
export type RunState = components["schemas"]["RunState"];

const part = <T extends z.ZodMiniType>(value: T) =>
  z.object({
    status: z.enum(healthPartMetaStatusValues),
    checked_at: instantSchema,
    trace_id: z.nullable(textSchema),
    value: z.nullable(value),
  });

const runSummarySchema = z.object({
  issues: severityCountsSchema,
  episodes: z.object({ count: countSchema, cells: countSchema }),
  notes: part(
    z.object({
      waiting: countSchema,
      for_you: countSchema,
      for_others: countSchema,
      approved: countSchema,
    }),
  ),
  figures: part(
    z.object({
      matched: countSchema,
      total: countSchema,
      held: countSchema,
    }),
  ),
});

export const runSchema = z.object({
  checked_at: instantSchema,
  id: z.uuid(),
  kind: z.enum(runKindValues),
  trigger: runTriggerSchema,
  day: daySchema,
  state: z.enum(runStateValues),
  scope: runScopeSchema,
  started_at: instantSchema,
  finished_at: z.nullable(instantSchema),
  file_count: countSchema,
  cell_count: countSchema,
  health_score: z.nullable(z.int().check(z.gte(0), z.lte(100))),
  load_id: z.nullable(z.uuid()),
  report_id: z.nullable(z.uuid()),
  superseded_by: z.nullable(z.uuid()),
  superseded_by_started_at: z.nullable(instantSchema),
  failure: z.nullable(textSchema),
  steps: z.array(runStepSchema),
  files: z.array(runFileSchema),
  summary: z.nullable(runSummarySchema),
  allowed_actions: z.array(z.enum(runAllowed_actionsValues)),
  withheld_actions: z.array(withheldActionSchema),
  partial: z.nullable(partialMarkSchema),
  stale: z.nullable(staleMarkSchema),
});
// The Zod schema of getRun's answer (E5, E6 §6): the run, its steps, files, links, failure, stat cards and actions.
