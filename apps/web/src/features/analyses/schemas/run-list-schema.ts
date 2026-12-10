import {
  type components,
  runKindValues,
  runPageAllowed_actionsValues,
  runScopeSummaryCellsValues,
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
  missingReasonSchema,
  runTriggerSchema,
  withheldActionSchema,
} from "./run-parts-schema";

export type RunListItem = components["schemas"]["RunListItem"];
export type RunPage = components["schemas"]["RunPage"];

const runListItemSchema = z.object({
  id: z.uuid(),
  kind: z.enum(runKindValues),
  day: daySchema,
  trigger: runTriggerSchema,
  scope: z.object({
    cells: z.enum(runScopeSummaryCellsValues),
    group_name: z.nullable(textSchema),
    cell_count: countSchema,
    kpi_count: z.nullable(countSchema),
  }),
  started_at: instantSchema,
  finished_at: z.nullable(instantSchema),
  state: z.enum(runStateValues),
  file_count: countSchema,
  health_score: z.nullable(z.int().check(z.gte(0), z.lte(100))),
  health_missing: z.nullable(missingReasonSchema),
  issue_counts: z.nullable(severityCountsSchema),
  issues_missing: z.nullable(missingReasonSchema),
  superseded_by: z.nullable(z.uuid()),
  superseded_by_started_at: z.nullable(instantSchema),
  partial: z.nullable(partialMarkSchema),
});

export const runPageSchema = z.object({
  data: z.array(runListItemSchema),
  next_cursor: z.nullable(textSchema),
  stale: z.nullable(staleMarkSchema),
  allowed_actions: z.array(z.enum(runPageAllowed_actionsValues)),
  withheld_actions: z.array(withheldActionSchema),
});
// The Zod schema of listRuns' answer (E1 §6): one page of runs, newest first, with the list's stale mark and its start action.
