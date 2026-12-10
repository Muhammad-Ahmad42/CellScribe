import {
  type components,
  loadSummaryStateValues,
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

export type LoadPage = components["schemas"]["LoadPage"];
export type LoadSummary = components["schemas"]["LoadSummary"];
export type LoadRun = components["schemas"]["LoadRun"];

export const loadRunSchema = z.object({
  id: z.uuid(),
  state: z.enum(runStateValues),
  finished_at: z.nullable(instantSchema),
  issue_counts: z.nullable(severityCountsSchema),
});

export const loadSummarySchema = z.object({
  id: z.uuid(),
  day: daySchema,
  state: z.enum(loadSummaryStateValues),
  arrived_at: instantSchema,
  file_count: countSchema,
  cell_count: countSchema,
  health_score: z.nullable(z.int().check(z.gte(0), z.lte(100))),
  run: z.nullable(loadRunSchema),
  partial: z.nullable(partialMarkSchema),
  stale: z.nullable(staleMarkSchema),
});

export const loadPageSchema = z.object({
  checked_at: instantSchema,
  data: z.array(loadSummarySchema),
  next_cursor: z.nullable(textSchema),
});
// The Zod schema of listLoads' answer (D1 §6): day-level loads with their data health, run and marks, and the server's checked_at.
