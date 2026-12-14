import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { fillWords } from "../lib/format-figures";
import type { NoteListItem } from "../lib/worklist-types";
import type { RunNotesWords } from "../lib/worklist-words";
import { CheckPill } from "./check-pill";
import { NoteAction } from "./note-action";

type RunNotesGridProps = {
  workspaceId: string;
  notes: readonly NoteListItem[];
  waited: (note: NoteListItem) => string;
  words: RunNotesWords;
  labelledBy: string;
};

export function RunNotesGrid({
  workspaceId,
  notes,
  waited,
  words,
  labelledBy,
}: RunNotesGridProps) {
  const { own } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{own.note}</TableHeadCell>
      <TableHeadCell>{own.check}</TableHeadCell>
      <TableHeadCell>{own.approverColumn}</TableHeadCell>
      <TableHeadCell numeric>{own.waiting}</TableHeadCell>
      <TableHeadCell className="pe-4">
        <span className="sr-only">{own.action}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      density="compact"
      aria-labelledby={labelledBy}
      minWidth="card-table"
      head={head}
      className="relative max-tablet:hidden"
    >
      {notes.map((note) => (
        <TableRow key={note.id}>
          <TableCell className="ps-card-inline whitespace-normal">
            <span className="font-medium">{note.cell_name}</span>
            {fillWords(own.kpiAfter, { kpi: note.kpi_short_name })}
          </TableCell>
          <TableCell>
            <CheckPill note={note} words={words} />
          </TableCell>
          <TableCell
            className={note.waiting_for_you ? "font-medium" : undefined}
          >
            {note.waiting_for_you ? own.you : (note.approver_name ?? "—")}
          </TableCell>
          <TableCell numeric className="text-text-muted">
            {waited(note)}
          </TableCell>
          <TableCell className="pe-2 text-end">
            <NoteAction workspaceId={workspaceId} note={note} words={words} />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// E6's notes table (E6 §4): the note, its number check, who reviews it, how long it has waited, and Review or Open.
