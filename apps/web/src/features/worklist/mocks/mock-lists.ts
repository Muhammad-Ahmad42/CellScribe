import type {
  IssuePage,
  IssueQuery,
  IssueRow,
  Note,
  NotePage,
} from "../lib/worklist-types";
import { ISSUE_NR04122 } from "./board-rows";
import { NOTE_NR04122 } from "./issue-nr04122";
import { onePerEpisode } from "./issue-pages.fixtures";
import { issuesFixtures } from "./issues.fixtures";
import { noteMemory } from "./mock-note-memory";
import { offsetOf, variant } from "./mock-reads";
import { notesFixtures } from "./notes.fixtures";

function markOf(note: Note): IssueRow["note"] {
  const waiting = note.state === "waiting";
  return {
    state: note.state,
    none_reason: note.none_reason,
    approver_name: waiting ? (note.approval?.approver_name ?? null) : null,
    waiting_for_you: waiting && note.approval?.waiting_for_you === true,
    figure_held: note.number_check.mismatches.length > 0,
  };
}

const reference = () => noteMemory.read(NOTE_NR04122);

function withNote(row: IssueRow): IssueRow {
  if (row.id !== ISSUE_NR04122) return row;
  const note = reference();
  return note ? { ...row, note: markOf(note) } : row;
}

export function issuePage(query: IssueQuery): IssuePage {
  const { group, severity, limit, cursor } = query;
  const source = group ? issuesFixtures.run17NovGroup : issuesFixtures.run17Nov;
  const matching = source.data.filter(
    (row) => !severity || row.severity === severity,
  );
  const listed = query.onePerEpisode ? onePerEpisode(matching) : matching;
  const rows = listed.map(withNote);
  const start = offsetOf(cursor);
  const end = start + limit;
  return structuredClone({
    ...source,
    data: rows.slice(start, end),
    next_cursor: end < rows.length ? String(end) : null,
  });
}

export function notePage(state: Note["state"] | undefined): NotePage {
  const { waitingNone, waitingRun17Nov } = notesFixtures;
  if (state === "waiting" && variant() === "notesReviewed") return waitingNone;
  const note = reference();
  const open = state !== "waiting" || note?.state === "waiting";
  const data = waitingRun17Nov.data.filter(
    ({ id }) => open || id !== NOTE_NR04122,
  );
  return structuredClone({ ...waitingRun17Nov, data });
}
// Mock only: E6's and D1's lists with the reference issue's note as it stands now, so a decision on D4 or E7 shows here too.
