import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import type { TypeRow } from "../lib/operations-emails";
import type { OperationsWords } from "../lib/operations-words";
import { OperationsTypeLink } from "./operations-type-link";

type EmailsTableProps = { rows: readonly TypeRow[]; words: OperationsWords };

const FIRST = "ps-card-inline";
const LAST = "pe-card-inline";

export function OperationsEmailsTable({ rows, words }: EmailsTableProps) {
  const { columns, caption, frame } = words.emails;
  const head = (
    <>
      <TableHeadCell className={FIRST}>{columns.type}</TableHeadCell>
      <TableHeadCell numeric>{columns.emails}</TableHeadCell>
      <TableHeadCell numeric>{columns.own}</TableHeadCell>
      <TableHeadCell numeric className={LAST}>
        {columns.approved}
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      caption={caption}
      aria-label={frame}
      minWidth="card-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <TableRow key={row.type}>
          <TableCell className={FIRST}>
            <OperationsTypeLink row={row} />
          </TableCell>
          <TableCell numeric>{row.count}</TableCell>
          <TableCell numeric>{row.own}</TableCell>
          <TableCell numeric className={LAST}>
            {row.approved}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// H3's Emails by type table (H3 §4): the type word, emails, sent on their own and approved before sending, seven rows in F2's order.
