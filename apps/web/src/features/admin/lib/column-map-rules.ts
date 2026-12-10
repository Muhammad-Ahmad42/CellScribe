import { fillTemplate } from "@/lib/format";

import type { ColumnMap } from "../schemas/column-map-schema";
import type { FormulaValues, KpiFormula } from "../schemas/kpi-formula-schema";
import { targetOf } from "./column-map-targets";

export type RuleWords = {
  cellAndDate: string;
  once: string;
  pair: string;
  weight: string;
  noVolume: string;
};

export type KpiColumns = {
  value: string | null;
  numerator: string | null;
  denominator: string | null;
};

export type MappingIssues = {
  form: string | null;
  rows: Record<number, string>;
  formulas: Record<number, string>;
};

const EMPTY_COLUMNS: KpiColumns = {
  value: null,
  numerator: null,
  denominator: null,
};

const PART = {
  kpi_value: "value",
  kpi_numerator: "numerator",
  kpi_denominator: "denominator",
} as const;

export function kpiColumnsOf(
  map: ColumnMap | null,
  keys: readonly string[],
): Map<number, KpiColumns> {
  const found = new Map<number, KpiColumns>();
  map?.columns.forEach((column, index) => {
    const target = targetOf(keys[index] ?? "");
    if (!target || target.slot === null || !(target.kind in PART)) return;
    const part = PART[target.kind as keyof typeof PART];
    const held = found.get(target.slot) ?? EMPTY_COLUMNS;
    found.set(target.slot, { ...held, [part]: column.header });
  });
  return found;
}

export function hasCounters(
  kpi: KpiFormula,
  columns: Map<number, KpiColumns> | null,
): boolean {
  const mine = columns?.get(kpi.slot);
  if (!mine) return kpi.has_counters;
  return mine.numerator !== null && mine.denominator !== null;
}

function rowIssues(
  map: ColumnMap,
  keys: readonly string[],
  labelOf: (key: string) => string,
  words: RuleWords,
) {
  const rows: Record<number, string> = {};
  const first = new Map<string, string>();
  keys.forEach((key, index) => {
    if (!key || key === "ignored") return;
    const header = map.columns[index]?.header ?? "";
    const held = first.get(key);
    if (held === undefined) first.set(key, header);
    else
      rows[index] = fillTemplate(words.once, {
        target: labelOf(key),
        header: held,
      });
  });
  for (const [slot, parts] of kpiColumnsOf(map, keys)) {
    if ((parts.numerator === null) === (parts.denominator === null)) continue;
    const index = keys.findIndex(
      (key) => key.endsWith(`:${slot}`) && !key.startsWith("kpi_value"),
    );
    if (index >= 0 && rows[index] === undefined) rows[index] = words.pair;
  }
  return rows;
}

export function needsWeight(
  kpi: KpiFormula,
  values: FormulaValues,
  columns: Map<number, KpiColumns> | null,
): boolean {
  return values.agg === "ratio" && !hasCounters(kpi, columns);
}

export function mappingIssues(
  input: {
    map: ColumnMap | null;
    keys: readonly string[];
    kpis: readonly KpiFormula[];
    formulas: readonly FormulaValues[];
  },
  labelOf: (key: string) => string,
  words: RuleWords,
): MappingIssues {
  const { map, keys, kpis, formulas } = input;
  const counted = (kind: string) => keys.filter((key) => key === kind).length;
  const form =
    map && (counted("cell") !== 1 || counted("date") !== 1)
      ? words.cellAndDate
      : null;
  const rows = map ? rowIssues(map, keys, labelOf, words) : {};
  const columns = map ? kpiColumnsOf(map, keys) : null;
  const issues: Record<number, string> = {};
  kpis.forEach((kpi, index) => {
    const values = formulas[index];
    if (!values || !needsWeight(kpi, values, columns)) return;
    const mapped = columns?.get(kpi.slot)?.value ?? null;
    if (map && mapped === null) return;
    if (values.weight === null) issues[kpi.slot] = words.weight;
  });
  return { form, rows, formulas: issues };
}

export const hasIssues = (issues: MappingIssues) =>
  issues.form !== null ||
  Object.keys(issues.rows).length > 0 ||
  Object.keys(issues.formulas).length > 0;
// J8's mapping rules (P78, J8-Q4): one cell and one date column, a target once, a numerator with its denominator, a weight for a rate.
