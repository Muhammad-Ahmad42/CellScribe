import type { SortDirection } from "@/components/ui/table-head-cell";

import type { WorklistSort } from "./worklist-page-types";

export type SortColumn =
  "cell" | "kpi" | "nowVsNormal" | "cause" | "impact" | "severity" | "status";

const KEYS: Record<SortColumn, string> = {
  cell: "cell",
  kpi: "kpi",
  nowVsNormal: "deviation",
  cause: "cause",
  impact: "impact",
  severity: "severity",
  status: "state",
};

const FIGURES: readonly SortColumn[] = ["nowVsNormal", "impact", "severity"];

export const DEFAULT_SORT: WorklistSort = "-impact";

export function nextSort(current: WorklistSort, column: SortColumn) {
  const key = KEYS[column];
  const down = current === `-${key}`;
  const up = current === key;
  if (down) return key as WorklistSort;
  if (up) return `-${key}` as WorklistSort;
  return (FIGURES.includes(column) ? `-${key}` : key) as WorklistSort;
}

export function directionOf(
  current: WorklistSort,
  column: SortColumn,
): SortDirection | undefined {
  const key = KEYS[column];
  if (current === `-${key}`) return "descending";
  if (current === key) return "ascending";
  return undefined;
}

export function sortedColumn(current: WorklistSort): SortColumn {
  const key = current.replace("-", "");
  const found = Object.entries(KEYS).find(([, value]) => value === key);
  return (found?.[0] as SortColumn | undefined) ?? "impact";
}
// D2's sorting (D2 §4, §7): the column each sort key belongs to, one sorted column, figures descending first and text ascending.
