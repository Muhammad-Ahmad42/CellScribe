"use client";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { formatShortDay } from "@/lib/format";

import { squareDetail, squareWord } from "../lib/network-health-text";
import type { NetworkHealthWords } from "../lib/network-health-words";
import type { HeatmapRowData } from "../schemas/network-health-schema";

type HeatmapTableProps = {
  rows: readonly HeatmapRowData[];
  days: readonly string[];
  caption: string;
  cells: boolean;
  words: NetworkHealthWords;
};

const PINNED = "sticky start-0 z-(--z-sticky)";

export function HeatmapTable(props: HeatmapTableProps) {
  const { rows, days, caption, cells, words } = props;
  const head = (
    <>
      <TableHeadCell className={`${PINNED} bg-table-head`}>
        {cells ? words.table.cellHead : words.table.groupHead}
      </TableHeadCell>
      {days.map((day) => (
        <TableHeadCell key={day}>{formatShortDay(day)}</TableHeadCell>
      ))}
    </>
  );
  return (
    <Table framed={false} caption={caption} head={head} data-heatmap-table>
      {rows.map((row) => (
        <TableRow key={row.id}>
          <TableCell header className={`${PINNED} bg-surface-1 font-medium`}>
            {row.name}
          </TableCell>
          {row.squares.map((square) => (
            <TableCell key={square.day} className="py-2">
              <span className="block">{squareWord(square, words)}</span>
              <span className="block text-meta text-text-muted">
                {squareDetail(square, words)}
              </span>
            </TableCell>
          ))}
        </TableRow>
      ))}
    </Table>
  );
}
// The heatmap as a table (D6 §4, §12): every square in words, days as column headers, names as row headers pinned at the start.
