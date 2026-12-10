import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { RowView } from "../lib/run-list-view";
import type { RunsWords } from "../lib/runs-words";
import { RunRow } from "./run-row";

type RunsTableProps = { rows: readonly RowView[]; words: RunsWords };

export function RunsTable({ rows, words }: RunsTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.run}</TableHeadCell>
      <TableHeadCell>{columns.started}</TableHeadCell>
      <TableHeadCell numeric>{columns.files}</TableHeadCell>
      <TableHeadCell numeric>{columns.health}</TableHeadCell>
      <TableHeadCell numeric>{columns.issues}</TableHeadCell>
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
        <RunRow key={row.id} row={row} words={words} />
      ))}
    </Table>
  );
}
// E1's table (E1 §4): sticky header, 48-high rows, figures at the end, scrolling sideways in its frame below the issues table's width.
