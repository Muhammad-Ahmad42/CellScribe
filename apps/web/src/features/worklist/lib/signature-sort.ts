import type { SortDirection } from "@/components/ui/table-head-cell";

import type { SignatureSort } from "./fault-signature-types";

export type SignatureColumn =
  "fired_cells_today" | "fired_90d" | "last_fired_day" | "name";

export const columnOf = (sort: SignatureSort): SignatureColumn =>
  sort.replace("-", "") as SignatureColumn;

export function directionOf(
  sort: SignatureSort,
  column: SignatureColumn,
): SortDirection | undefined {
  if (columnOf(sort) !== column) return undefined;
  return sort.startsWith("-") ? "descending" : "ascending";
}

export function nextSort(
  sort: SignatureSort,
  column: SignatureColumn,
): SignatureSort {
  if (columnOf(sort) === column) {
    return (sort.startsWith("-") ? column : `-${column}`) as SignatureSort;
  }
  return (column === "name" ? column : `-${column}`) as SignatureSort;
}
// The one sorted column of D7's table (§4.3): which column and way a sort names, and what a press on a header asks for next.
