import { fillTemplate } from "@/lib/format";

import type {
  ColumnAssignment,
  ColumnMap,
  ColumnTarget,
  MappedColumn,
} from "../schemas/column-map-schema";
import type { KpiFormula } from "../schemas/kpi-formula-schema";

export type TargetWords = {
  cell: string;
  date: string;
  value: string;
  numerator: string;
  denominator: string;
  ignore: string;
};

export const NOT_MAPPED = "";

const KPI_KINDS = ["kpi_value", "kpi_numerator", "kpi_denominator"] as const;
type KpiTargetKind = (typeof KPI_KINDS)[number];

const isKpiKind = (kind: string): kind is KpiTargetKind =>
  KPI_KINDS.some((each) => each === kind);

export function targetKey(target: ColumnTarget | null): string {
  if (!target) return NOT_MAPPED;
  return target.slot === null ? target.kind : `${target.kind}:${target.slot}`;
}

export function targetOf(key: string): ColumnTarget | null {
  if (key === "cell" || key === "date" || key === "ignored") {
    return { kind: key, slot: null };
  }
  const [kind = "", slot = ""] = key.split(":");
  const number = Number(slot);
  if (!isKpiKind(kind) || !Number.isInteger(number)) return null;
  return { kind, slot: number };
}

const PART: Record<KpiTargetKind, keyof TargetWords> = {
  kpi_value: "value",
  kpi_numerator: "numerator",
  kpi_denominator: "denominator",
};

export function targetLabel(
  key: string,
  kpis: readonly KpiFormula[],
  words: TargetWords,
): string {
  const target = targetOf(key);
  if (!target) return key;
  if (target.kind === "ignored") return words.ignore;
  if (!isKpiKind(target.kind)) return words[target.kind];
  const kpi = kpis.find((each) => each.slot === target.slot)?.name;
  return fillTemplate(words[PART[target.kind]], { kpi: kpi ?? "—" });
}

export function targetOptions(
  kpis: readonly KpiFormula[],
  words: TargetWords,
): { value: string; label: string }[] {
  const keys = [
    "cell",
    "date",
    ...kpis.flatMap((kpi) => KPI_KINDS.map((kind) => `${kind}:${kpi.slot}`)),
    "ignored",
  ];
  return keys.map((value) => ({
    value,
    label: targetLabel(value, kpis, words),
  }));
}

export type DraftState = MappedColumn["state"];

export function draftState(column: MappedColumn, key: string): DraftState {
  if (key === NOT_MAPPED) return "not_mapped";
  if (key === "ignored") return "ignored";
  const unchanged = key === targetKey(column.target);
  return unchanged && column.state === "not_in_file" ? "not_in_file" : "mapped";
}

export const columnKeysOf = (map: ColumnMap): string[] =>
  map.columns.map((column) => targetKey(column.target));

export function assignmentsOf(
  map: ColumnMap,
  keys: readonly string[],
): ColumnAssignment[] {
  return map.columns.map((column, index) => ({
    header: column.header,
    target: targetOf(keys[index] ?? NOT_MAPPED),
  }));
}
// J8's "Maps to" values: a target as one Select value and back, its words, the options in the spec's order, and a row's draft pill.
