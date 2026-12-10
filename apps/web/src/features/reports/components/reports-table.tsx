import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { ReportListWords } from "../lib/report-list-words";
import type { RowView } from "../lib/report-list-view";
import { ReportRow } from "./report-row";

type ReportsTableProps = { rows: readonly RowView[]; words: ReportListWords };

export function ReportsTable({ rows, words }: ReportsTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.report}</TableHeadCell>
      <TableHeadCell>{columns.period}</TableHeadCell>
      <TableHeadCell>{columns.scope}</TableHeadCell>
      <TableHeadCell numeric>{columns.health}</TableHeadCell>
      <TableHeadCell>{columns.state}</TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      caption={words.caption}
      minWidth="issues-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <ReportRow key={row.id} row={row} dash={words.dash} />
      ))}
    </Table>
  );
}
// G1's table (G1 §4): sticky header, 48-high rows, data health at the end, scrolling sideways in its frame.
