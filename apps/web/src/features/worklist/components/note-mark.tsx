import {
  circleCheckGlyph,
  clockGlyph,
  statusUnknownGlyph,
  triangleAlertGlyph,
  xGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { IssueRow } from "../lib/worklist-types";
import type { SharedWords } from "../lib/worklist-words";
import { IssueLink } from "./issue-link";

type NoteMarkProps = {
  workspaceId: string;
  row: IssueRow;
  words: SharedWords;
};

export function noteWord(note: IssueRow["note"], words: SharedWords): string {
  if (note === null) return words.note.unavailable;
  if (note.state === "waiting") {
    if (note.waiting_for_you) return words.note.waitingForYou;
    if (note.figure_held) return words.note.figureHeld;
    return note.approver_name ?? "";
  }
  if (note.state === "none") {
    return note.none_reason === "minor" ? words.note.minor : words.note.noNote;
  }
  return words.note[note.state];
}

export function NoteMark({ workspaceId, row, words }: NoteMarkProps) {
  const { note } = row;
  const word = noteWord(note, words);
  if (note === null) {
    return <span className="text-secondary text-text-muted">{word}</span>;
  }
  if (note.state === "waiting" && note.waiting_for_you) {
    return (
      <IssueLink
        workspaceId={workspaceId}
        issueId={row.id}
        className="rounded-full font-normal no-underline"
      >
        <Pill tone="primary" icon={clockGlyph}>
          {word}
        </Pill>
      </IssueLink>
    );
  }
  if (note.state === "waiting" && note.figure_held) {
    return (
      <Pill tone="warning" icon={triangleAlertGlyph}>
        {word}
      </Pill>
    );
  }
  if (note.state === "waiting" || note.state === "expired") {
    return (
      <Pill tone="neutral" icon={clockGlyph}>
        {word}
      </Pill>
    );
  }
  if (note.state === "approved")
    return (
      <Pill tone="success" icon={circleCheckGlyph}>
        {word}
      </Pill>
    );
  if (note.state === "rejected")
    return (
      <Pill tone="neutral" icon={xGlyph}>
        {word}
      </Pill>
    );
  if (note.none_reason === "minor") {
    return <span className="text-secondary text-text-muted">{word}</span>;
  }
  return (
    <Pill tone="outline" icon={statusUnknownGlyph}>
      {word}
    </Pill>
  );
}
// E6's Note column (E6 §8): waiting for you as a link to D4, waiting for another, held back, approved, rejected, no note, or minor.
