import {
  type components,
  missingCodeValues,
  runStepKeyValues,
  runStepStateValues,
  runTriggerValues,
  stepFailureCodeValues,
  stepFigureUnitValues,
  stepWarningCodeValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { countSchema, instantSchema, textSchema } from "./marks-schema";

export type RunCells = components["schemas"]["RunCells"];
export type RunScope = components["schemas"]["RunScope"];
export type RunStep = components["schemas"]["RunStep"];
export type RunStepKey = components["schemas"]["RunStepKey"];
export type RunTrigger = components["schemas"]["RunTrigger"];

export const runTriggerSchema = z.enum(runTriggerValues);

export const runCellsSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("all") }),
  z.object({ kind: z.literal("group"), group_id: z.uuid() }),
  z.object({
    kind: z.literal("list"),
    names: z.array(textSchema).check(z.minLength(1)),
  }),
]);

const slotsSchema = z.nullable(z.array(z.int().check(z.gte(1))));

export const runScopeSchema = z.object({
  cells: runCellsSchema,
  group_name: z.nullable(textSchema),
  excluded_cell_ids: z.array(z.int()),
  cell_count: countSchema,
  kpi_slots: slotsSchema,
  kpi_count: z.nullable(countSchema),
});

const nullableInstant = z.nullable(instantSchema);

export const runStepSchema = z.object({
  key: z.enum(runStepKeyValues),
  state: z.enum(runStepStateValues),
  started_at: nullableInstant,
  finished_at: nullableInstant,
  done_by_load: z.boolean(),
  figure: z.nullable(
    z.object({
      value: z.number(),
      of: z.nullable(z.number()),
      unit: z.enum(stepFigureUnitValues),
    }),
  ),
  warnings: z.array(
    z.object({
      code: z.enum(stepWarningCodeValues),
      count: countSchema,
      text: textSchema,
    }),
  ),
  reason: z.nullable(
    z.object({
      code: z.enum(stepFailureCodeValues),
      text: textSchema,
      file_name: z.nullable(textSchema),
      load_id: z.nullable(z.uuid()),
      rows_rejected: z.nullable(countSchema),
      attempts: z.nullable(countSchema),
      trace_id: z.nullable(textSchema),
    }),
  ),
});

export const runFileSchema = z.object({
  load_id: z.uuid(),
  file_name: textSchema,
  health_score: z.nullable(z.int().check(z.gte(0), z.lte(100))),
});

export const withheldActionSchema = z.object({
  action: textSchema,
  code: z.enum(withheldActionCodeValues),
  reason: textSchema,
  required_roles: z.array(textSchema),
});

export const missingReasonSchema = z.object({
  code: z.enum(missingCodeValues),
  text: textSchema,
});
// The Zod parts a run's answers share (E1, E2, E5 §6): its trigger, cells and scope, steps, files, withheld actions and missing reasons.
