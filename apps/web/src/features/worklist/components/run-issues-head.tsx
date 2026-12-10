import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { RunIssuesWords } from "../lib/worklist-words";

export function Head({ words }: { words: RunIssuesWords }) {
  const { own } = words;
  return (
    <>
      <TableHeadCell className="w-rank-column ps-card-inline">
        <span aria-hidden="true">{own.rank}</span>
        <span className="sr-only">{own.rankName}</span>
      </TableHeadCell>
      <TableHeadCell>{own.cell}</TableHeadCell>
      <TableHeadCell>{own.kpi}</TableHeadCell>
      <TableHeadCell numeric>{own.nowVsNormal}</TableHeadCell>
      <TableHeadCell numeric>{own.impact}</TableHeadCell>
      <TableHeadCell>{own.cause}</TableHeadCell>
      <TableHeadCell>{own.severity}</TableHeadCell>
      <TableHeadCell>{own.note}</TableHeadCell>
    </>
  );
}
// The head of E6's issues table (E6 §4, §12): "#" read as Rank, then each column's name.
