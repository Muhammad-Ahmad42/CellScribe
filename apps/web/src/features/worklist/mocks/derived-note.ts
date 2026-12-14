import { formatCount, formatFigure } from "@/lib/format";
import { mockContentHash } from "@/lib/mock";

import type {
  IssueRow,
  Note,
  NoteApproval,
  NumberCheck,
  Segment,
} from "../lib/worklist-types";
import { noteIdOf } from "./derived-issue";
import { figure, waitingForYou } from "./note-nr04122";
import { waitingRun17Nov } from "./notes-waiting.fixtures";

type RowNote = NonNullable<IssueRow["note"]>;

const UNREAD: RowNote = {
  state: "none",
  none_reason: "not_enough_data",
  approver_name: null,
  waiting_for_you: false,
  figure_held: false,
};

const noteOf = (row: IssueRow): RowNote => row.note ?? UNREAD;

const HELD: Segment = {
  figure: { text: "58%", fact_id: "cause.Held58", check: "held" },
};

function bodyOf(row: IssueRow): Segment[] {
  const shown = (value: number | null) =>
    value === null ? "—" : formatFigure(value, row.unit);
  const tail: Segment[] = noteOf(row).figure_held ? [HELD] : [];
  return [
    { text: `${row.kpi_name} on ${row.cell_name} was ` },
    figure(shown(row.value), `kpi_value.${row.rank}`),
    { text: " on 17 Nov, against a normal " },
    figure(shown(row.normal), `baseline.${row.rank}`),
    { text: ". The day counted " },
    figure(formatCount(row.impact_count ?? 0), `count.${row.rank}`),
    { text: ` ${row.impact_unit ?? "attempts"}.` },
    ...tail,
  ];
}

function checkOf(row: IssueRow): NumberCheck {
  const listed = waitingRun17Nov.data.find((note) => note.issue_id === row.id);
  const { matched, total } = listed?.number_check ?? { matched: 3, total: 3 };
  return {
    matched,
    total,
    mismatches: noteOf(row).figure_held
      ? [{ figure: "58%", source_value: "57%" }]
      : [],
  };
}

function approvalOf(row: IssueRow, noteId: string): NoteApproval | null {
  const base = waitingForYou.approval;
  if (!base || noteOf(row).state === "none") return null;
  const done = noteOf(row).state === "approved";
  return {
    ...base,
    id: noteId.replace("019a8c", "019a8d"),
    content_hash: mockContentHash(noteId),
    status: done ? "decided" : "pending",
    approver_name: noteOf(row).approver_name ?? base.approver_name,
    waiting_for_you: false,
    decision: done ? "approved" : null,
    decided_by: done ? { id: noteId, name: "Layla Haddad" } : null,
    decided_at: done ? "2026-11-18T04:10:00Z" : null,
  };
}

export function derivedNote(row: IssueRow): Note {
  const id = noteIdOf(row);
  const none = noteOf(row).state === "none";
  const waiting = noteOf(row).state === "waiting";
  return {
    ...waitingForYou,
    id,
    issue_id: row.id,
    state: noteOf(row).state,
    none_reason: noteOf(row).none_reason,
    body: none ? [] : bodyOf(row),
    number_check: none
      ? { matched: 0, total: 0, mismatches: [] }
      : checkOf(row),
    data_used: none ? [] : ["Daily KPI file, 17 Nov"],
    not_checked: [],
    approval: approvalOf(row, id),
    actions: [],
    allowed_actions: waiting ? ["edit"] : [],
    withheld_actions: waiting
      ? (["approve", "reject"] as const).map((action) => ({
          action,
          code: "assigned_elsewhere" as const,
          reason: `This note waits for ${noteOf(row).approver_name}.`,
          required_roles: [],
        }))
      : [],
  };
}
// Mock only: the note behind each row that no fixture draws, in the state E6 shows for it, waiting for its own approver.
