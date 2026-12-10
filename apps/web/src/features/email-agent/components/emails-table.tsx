import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { fillTemplate } from "@/lib/format";

import type { EmailRowView } from "../lib/email-row-view";
import type { EmailsWords } from "../lib/emails-words";
import { EmailRow } from "./email-row";

type EmailsTableProps = {
  rows: readonly EmailRowView[];
  words: EmailsWords;
  zone: string;
  canOpen: boolean;
};

export function EmailsTable({ rows, words, zone, canOpen }: EmailsTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell
        className="ps-card-inline"
        aria-label={fillTemplate(words.receivedName, { zone })}
      >
        {columns.received}
      </TableHeadCell>
      <TableHeadCell>{columns.from}</TableHeadCell>
      <TableHeadCell>{columns.subject}</TableHeadCell>
      <TableHeadCell>{columns.type}</TableHeadCell>
      <TableHeadCell numeric>{columns.confidence}</TableHeadCell>
      <TableHeadCell numeric className="max-wide:hidden">
        {columns.files}
      </TableHeadCell>
      <TableHeadCell className="pe-card-inline">{columns.state}</TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      density="compact"
      stickyHead
      caption={words.caption}
      minWidth="issues-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <EmailRow key={row.id} row={row} words={words} canOpen={canOpen} />
      ))}
    </Table>
  );
}
// F2's table (F2 §4): compact 32-high rows, a sticky header, scrolling sideways in its frame below the issues table's width.
