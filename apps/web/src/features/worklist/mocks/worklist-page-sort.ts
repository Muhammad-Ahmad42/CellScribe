import type { WorklistRow, WorklistSort } from "../lib/worklist-page-types";

const SEVERITY = { critical: 3, major: 2, minor: 1 } as const;
const STATE = { new: 1, assigned: 2, watching: 3, dismissed: 4 } as const;

type Key = string | number | null;

function keyOf(row: WorklistRow, key: string): Key {
  switch (key) {
    case "impact":
      return row.impact_count;
    case "deviation":
      return row.value === null || !row.normal
        ? null
        : Math.abs(row.value - row.normal) / Math.abs(row.normal);
    case "cell":
      return row.kind === "issue" ? row.cell.name : row.name;
    case "kpi":
      return row.kpi.name;
    case "cause":
      return (
        (row.kind === "issue" ? row.likely_cause : row.cause)?.family ?? null
      );
    case "severity":
      return SEVERITY[row.severity];
    default:
      return STATE[row.triage.state];
  }
}

function compare(x: Key, y: Key, down: boolean): number {
  if (x === y) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  const order = x < y ? -1 : 1;
  return down ? -order : order;
}

export function rowSorter(sort: WorklistSort) {
  if (sort === "-impact") {
    return (a: WorklistRow, b: WorklistRow) => a.rank - b.rank;
  }
  const down = sort.startsWith("-");
  const key = sort.replace("-", "");
  return (a: WorklistRow, b: WorklistRow) =>
    compare(keyOf(a, key), keyOf(b, key), down) || a.rank - b.rank;
}
// Mock only: the API's ranking for the default sort, else one sorted column, a missing value last, then by rank.
