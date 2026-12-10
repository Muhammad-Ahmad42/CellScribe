import type { Note } from "../lib/worklist-types";
import { rowByNote } from "./derived-issue";
import { derivedNote } from "./derived-note";
import { issuesFixtures } from "./issues.fixtures";
import { isMvp, variant } from "./mock-reads";
import { notesFixtures } from "./notes.fixtures";

const BY_VARIANT: Readonly<Record<string, Note | undefined>> = {
  noteForOthers: notesFixtures.waitingForOthers,
  noteApproved: notesFixtures.approved,
  noteRejected: notesFixtures.rejected,
  noteExpired: notesFixtures.expired,
  noteFigureHeld: notesFixtures.figureHeld,
  noteFallback: notesFixtures.fallback,
  noteEdited: notesFixtures.edited,
  issueMinor: notesFixtures.noneMinor,
};

const DRAWN: readonly (readonly [string | null, Note])[] = [
  [issuesFixtures.notEnoughData.note_id, notesFixtures.noneNotEnoughData],
  [issuesFixtures.minor.note_id, notesFixtures.noneMinor],
];

export function baseNote(noteId: string): Note | null;
export function baseNote(noteId: null): Note;
export function baseNote(noteId: string | null): Note | null {
  const reference = BY_VARIANT[variant() ?? ""];
  const fallback = isMvp()
    ? notesFixtures.waitingForYouMvp
    : notesFixtures.waitingForYou;
  const note = reference ?? fallback;
  if (noteId === null || noteId === note.id) return note;
  const drawn = DRAWN.find(([id]) => id === noteId)?.[1];
  if (drawn) return { ...drawn, id: noteId };
  const row = rowByNote(noteId);
  return row ? derivedNote(row) : null;
}
// Mock only: a note as it stands before anyone touched it: the reference in its variant, a drawn one, a row's, or none at all.
