import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { formatCount } from "@/lib/format";

import { cellOf, columnTitle, marksOf } from "../lib/fact-cells";
import type { FigureSourceWords } from "../lib/figure-source-words";
import type { Fact, FactRow } from "../lib/worklist-types";
import { FactValue } from "./fact-value";

type FactRowsTableProps = {
  fact: Fact;
  rows: readonly FactRow[];
  own: FigureSourceWords;
  zone: string;
  caption: string;
};

export function FactRowsTable(props: FactRowsTableProps) {
  const { fact, rows, own, zone, caption } = props;
  const columns = fact.rows?.columns ?? [];
  const marked = rows.some((row) => row.marks.length > 0);
  const head = (
    <>
      <TableHeadCell numeric>{own.rows.rowColumn}</TableHeadCell>
      {columns.map((column) => (
        <TableHeadCell key={column.key} numeric={column.numeric}>
          {columnTitle(column.key, fact, own)}
        </TableHeadCell>
      ))}
      {marked ? <TableHeadCell>{own.rows.marks}</TableHeadCell> : null}
    </>
  );
  return (
    <Table
      density="compact"
      caption={caption}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <TableRow key={`${row.load_id}-${row.file_row}`}>
          <TableCell numeric>{formatCount(row.file_row)}</TableCell>
          {columns.map((column) => (
            <TableCell key={column.key} numeric={column.numeric}>
              <FactValue cell={cellOf(row, column, own, zone)} />
            </TableCell>
          ))}
          {marked ? (
            <TableCell>{marksOf(row, own).join(", ")}</TableCell>
          ) : null}
        </TableRow>
      ))}
    </Table>
  );
}
// O5's rows table (O5 §4): the compact table in its frame, a Row column first, marks as words, a missing value as a dash with its reason.
