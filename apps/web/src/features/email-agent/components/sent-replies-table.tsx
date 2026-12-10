import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { fillTemplate } from "@/lib/format";

import type { SentRowView } from "../lib/sent-reply-row-view";
import type { SentWords } from "../lib/sent-replies-words";
import { SentReplyRow } from "./sent-reply-row";

type SentRepliesTableProps = {
  rows: readonly SentRowView[];
  words: SentWords;
  zone: string;
};

export function SentRepliesTable({ rows, words, zone }: SentRepliesTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.reply}</TableHeadCell>
      <TableHeadCell>{columns.to}</TableHeadCell>
      <TableHeadCell>{columns.released}</TableHeadCell>
      <TableHeadCell>{columns.approvedBy}</TableHeadCell>
      <TableHeadCell
        numeric
        aria-label={`${columns.sent}. ${fillTemplate(words.sentName, { zone })}`}
      >
        {columns.sent}
      </TableHeadCell>
      <TableHeadCell numeric>
        <span className="sr-only">{words.row.run}</span>
      </TableHeadCell>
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
        <SentReplyRow key={row.id} row={row} words={words} />
      ))}
    </Table>
  );
}
// F6's table (F6 §4): compact 32-high rows, a sticky header, scrolling sideways in its frame below the issues table's width.
