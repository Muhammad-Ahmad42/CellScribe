import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { fillTemplate } from "@/lib/format";

import type { AuditRowView } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";
import { AuditEventRow } from "./audit-event-row";

type AuditEventsTableProps = {
  rows: readonly AuditRowView[];
  words: AuditWords;
  zone: string;
  onOpen: (seq: number) => void;
};

export function AuditEventsTable(props: AuditEventsTableProps) {
  const { rows, words, zone, onOpen } = props;
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.when}</TableHeadCell>
      <TableHeadCell>{columns.who}</TableHeadCell>
      <TableHeadCell>{columns.what}</TableHeadCell>
      <TableHeadCell>{columns.target}</TableHeadCell>
      <TableHeadCell numeric className="pe-card-inline">
        {columns.event}
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      caption={words.events.caption}
      aria-label={fillTemplate(words.events.tableName, { zone })}
      minWidth="approval-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <AuditEventRow key={row.id} row={row} words={words} onOpen={onOpen} />
      ))}
    </Table>
  );
}
// J14's table (J14 §4.1): a sticky header, newest first, the event's place at the end, scrolling sideways in its frame when narrow.
