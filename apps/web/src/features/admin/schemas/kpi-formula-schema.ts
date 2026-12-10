import {
  type components,
  kpiAggregationValues,
  kpiSettingBetterValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type KpiFormula = components["schemas"]["KpiSetting"];
export type KpiFormulaPage = components["schemas"]["KpiSettingPage"];
export type KpiFormulaUpdate = components["schemas"]["KpiSettingUpdate"];
export type KpiKind = components["schemas"]["KpiAggregation"];
export type KpiBetter = KpiFormula["better"];

export const KPI_KINDS = kpiAggregationValues;
export const KPI_BETTER = kpiSettingBetterValues;

const text = () => z.string().check(z.minLength(1));

export const kpiFormulaSchema = z.object({
  slot: z.int(),
  code: text(),
  name: text(),
  unit: text(),
  better: z.enum(kpiSettingBetterValues),
  agg: z.enum(kpiAggregationValues),
  weight_slot: z.nullable(z.int()),
  has_counters: z.boolean(),
  target: z.nullable(z.number()),
  alarm_at: z.nullable(z.number()),
  version: z.int(),
});

export const kpiFormulaPageSchema = z.object({
  data: z.array(kpiFormulaSchema),
  next_cursor: z.nullable(text()),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
});

export type FormulaValues = {
  slot: number;
  better: KpiBetter;
  agg: KpiKind;
  weight: number | null;
};

export const formulaValuesOf = (kpi: KpiFormula): FormulaValues => ({
  slot: kpi.slot,
  better: kpi.better,
  agg: kpi.agg,
  weight: kpi.weight_slot,
});

export function formulaUpdate(
  kpi: KpiFormula,
  values: FormulaValues,
): KpiFormulaUpdate | null {
  const update: KpiFormulaUpdate = {};
  if (values.better !== kpi.better) update.better = values.better;
  if (values.agg !== kpi.agg) update.agg = values.agg;
  if (values.weight !== kpi.weight_slot) update.weight_slot = values.weight;
  return Object.keys(update).length > 0 ? update : null;
}
// J8's KPI formulas from J6's settings read: the page, one KPI's form values, and the changed parts its PATCH sends (J8-Q3).
