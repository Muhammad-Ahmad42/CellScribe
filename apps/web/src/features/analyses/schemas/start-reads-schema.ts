import {
  type components,
  groupKindValues,
  kpiDefinitionBetterValues,
  loadDayPageAllowed_actionsValues,
  runStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { countSchema, daySchema, textSchema } from "./marks-schema";

export type LoadDayPage = components["schemas"]["LoadDayPage"];
export type LoadDay = components["schemas"]["LoadDay"];
export type GroupPage = components["schemas"]["GroupPage"];
export type Group = components["schemas"]["Group"];
export type KpiPage = components["schemas"]["KpiPage"];
export type KpiDefinition = components["schemas"]["KpiDefinition"];

const cursorSchema = z.nullable(textSchema);
const scoreSchema = z.nullable(countSchema.check(z.lte(100)));

const loadDaySchema = z.object({
  day: daySchema,
  file_count: z.int().check(z.gte(1)),
  cells_reported: countSchema,
  cells_expected: z.nullable(countSchema),
  health_score: scoreSchema,
  run: z.nullable(z.object({ id: z.uuid(), state: z.enum(runStateValues) })),
});

const withheldSchema = z.object({
  action: textSchema,
  code: z.enum(withheldActionCodeValues),
  reason: textSchema,
  required_roles: z.array(textSchema),
});

export const loadDayPageSchema = z.object({
  data: z.array(loadDaySchema),
  next_cursor: cursorSchema,
  allowed_actions: z.array(z.enum(loadDayPageAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const groupPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      kind: z.enum(groupKindValues),
      name: textSchema,
      cell_count: countSchema,
    }),
  ),
  next_cursor: cursorSchema,
});

export const kpiPageSchema = z.object({
  data: z.array(
    z.object({
      slot: z.int().check(z.gte(1)),
      code: textSchema,
      name: textSchema,
      unit: textSchema,
      better: z.enum(kpiDefinitionBetterValues),
    }),
  ),
  next_cursor: cursorSchema,
});
// The Zod schemas of E2's reads (E2 §6): the loaded days with what may be started, the cell groups and the KPI catalogue.
