import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow } from "../schemas/changes-schema";
import { ChangesRow } from "./changes-row";

type ChangesTableProps = {
  workspaceId: string;
  rows: readonly ChangeRow[];
  zone: string;
  words: ChangesWords;
};

export function ChangesTable({
  workspaceId,
  rows,
  zone,
  words,
}: ChangesTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">
        {columns.change}
      </TableHeadCell>
      <TableHeadCell>{columns.cells}</TableHeadCell>
      <TableHeadCell aria-sort="descending">
        {columns.done}
      </TableHeadCell>
      <TableHeadCell>{columns.window}</TableHeadCell>
      <TableHeadCell className="pe-card-inline">
        {columns.verdict}
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      minWidth="card-table"
      caption={words.caption}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <ChangesRow key={row.id} {...{ workspaceId, row, zone, words }} />
      ))}
    </Table>
  );
}
// D9's table (D9 §4): sticky header, five columns sorted by Done, newest first, scrolling sideways in its frame; hidden on a phone.
