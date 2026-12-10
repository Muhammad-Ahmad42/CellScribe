"use client";

import { useState } from "react";

import {
  TableHeadCell,
  type SortDirection,
} from "@/components/ui/table-head-cell";
import { TableSelectCell } from "@/components/ui/table-select-cell";

const COLUMNS = [
  { key: "cell", numeric: false, sortable: true },
  { key: "kpi", numeric: false, sortable: true },
  { key: "now", numeric: true, sortable: true },
  { key: "trend", numeric: false, sortable: false },
  { key: "cause", numeric: false, sortable: true },
  { key: "impact", numeric: true, sortable: true },
  { key: "severity", numeric: false, sortable: true },
  { key: "status", numeric: false, sortable: true },
] as const;

type Column = (typeof COLUMNS)[number]["key"];

type WorklistHeadProps = {
  words: Record<Column | "selectAll", string>;
};

type Sort = { column: Column; direction: SortDirection };

function flip(sort: Sort, column: Column): Sort {
  const again = sort.column === column && sort.direction === "descending";
  return { column, direction: again ? "ascending" : "descending" };
}

export function WorklistHead({ words }: WorklistHeadProps) {
  const [sort, setSort] = useState<Sort>({
    column: "impact",
    direction: "descending",
  });
  return (
    <>
      <TableSelectCell header label={words.selectAll} />
      {COLUMNS.map(({ key, numeric, sortable }) => (
        <TableHeadCell
          key={key}
          numeric={numeric}
          sort={sort.column === key ? sort.direction : undefined}
          onSort={sortable ? () => setSort(flip(sort, key)) : undefined}
        >
          {words[key]}
        </TableHeadCell>
      ))}
    </>
  );
}
// The Tables board's worklist head: select all, then the columns, one sorted by impact, falling; a click sorts by that column.
