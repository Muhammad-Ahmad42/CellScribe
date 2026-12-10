import { fillTemplate } from "@/lib/format";

import type { FormulaValues, KpiFormula } from "../schemas/kpi-formula-schema";
import type { KpiColumns } from "./column-map-rules";

export type FormulaWords = {
  counters: string;
  weighted: string;
  sum: string;
  mean: string;
  max: string;
  min: string;
  availability: string;
  none: string;
};

export type Counters = { numerator: string; denominator: string };

export function countersOf(
  kpi: KpiFormula,
  columns: KpiColumns | undefined,
  labels: { numerator: string; denominator: string },
): Counters | null {
  if (!columns) {
    if (!kpi.has_counters) return null;
    const kpiName = { kpi: kpi.name };
    return {
      numerator: fillTemplate(labels.numerator, kpiName),
      denominator: fillTemplate(labels.denominator, kpiName),
    };
  }
  const { numerator, denominator } = columns;
  return numerator !== null && denominator !== null
    ? { numerator, denominator }
    : null;
}

export function formulaText(
  values: FormulaValues,
  kpis: readonly KpiFormula[],
  counters: Counters | null,
  words: FormulaWords,
): string {
  if (values.agg !== "ratio") return words[values.agg];
  if (counters) return fillTemplate(words.counters, counters);
  const weight = kpis.find((kpi) => kpi.slot === values.weight)?.name;
  return fillTemplate(words.weighted, { kpi: weight ?? words.none });
}

export const volumeKpis = (
  kpis: readonly KpiFormula[],
  formulas: readonly FormulaValues[],
) => kpis.filter((_, index) => formulas[index]?.agg === "sum");
// J8's formula text (J8 §6), words only: the kind and the mapped counters, or the weight of a rate without counters.
