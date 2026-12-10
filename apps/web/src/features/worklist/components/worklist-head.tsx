"use client";

import { useEffect, useId } from "react";

import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableSelectCell } from "@/components/ui/table-select-cell";

import type { WorklistSort } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { directionOf, type SortColumn } from "../lib/worklist-sort";

type WorklistHeadProps = {
  sort: WorklistSort;
  all: boolean;
  mixed: boolean;
  words: WorklistPageWords;
  onSort: (column: SortColumn) => void;
  onTogglePage: () => void;
};

const COLUMNS = [
  ["cell", false],
  ["kpi", false],
  ["nowVsNormal", true],
  ["trend", false],
  ["cause", false],
  ["impact", true],
  ["severity", false],
  ["status", false],
] as const;

export function WorklistHead(props: WorklistHeadProps) {
  const { sort, all, mixed, words, onSort, onTogglePage } = props;
  const id = useId();
  useEffect(() => {
    const box = document.getElementById(id);
    if (box instanceof HTMLInputElement) box.indeterminate = mixed;
  }, [id, mixed]);
  const { column } = words.own;
  return (
    <>
      <TableSelectCell
        header
        id={id}
        label={words.own.selectPage}
        checked={all}
        aria-checked={mixed ? "mixed" : all}
        onChange={onTogglePage}
      />
      <TableHeadCell className="w-rank-column">{column.rank}</TableHeadCell>
      {COLUMNS.map(([name, numeric]) => {
        const sortable = name !== "trend";
        const direction = sortable ? directionOf(sort, name) : undefined;
        return (
          <TableHeadCell
            key={name}
            numeric={numeric}
            className={sortable ? undefined : "@max-trend-column:hidden"}
            sort={direction}
            onSort={sortable ? () => onSort(name as SortColumn) : undefined}
          >
            {column[name]}
          </TableHeadCell>
        );
      })}
    </>
  );
}
// D2's header row (D2 §4, §12): the page's select box, mixed when some rows are chosen, and sortable headers with one sorted column.
