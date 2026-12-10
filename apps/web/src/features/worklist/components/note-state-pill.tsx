import {
  circleCheckGlyph,
  clockGlyph,
  statusUnknownGlyph,
  xGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { fillWords, timeText } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";

type NoteStatePillProps = { note: Note; zone: string; words: IssueWords };

export function NoteStatePill({ note, zone, words }: NoteStatePillProps) {
  const { own } = words;
  const approval = note.approval;
  if (note.state === "approved")
    return (
      <Pill tone="success" icon={circleCheckGlyph}>
        {own.approved}
      </Pill>
    );
  if (note.state === "rejected")
    return (
      <Pill tone="neutral" icon={xGlyph}>
        {own.rejected}
      </Pill>
    );
  if (note.state === "expired")
    return (
      <Pill tone="neutral" icon={clockGlyph}>
        {own.expired}
      </Pill>
    );
  if (note.state === "none" || !approval) {
    return note.none_reason === "minor" ? null : (
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {own.noNote}
      </Pill>
    );
  }
  if (approval.waiting_for_you) {
    const since = fillWords(own.waitingSince, {
      time: timeText(approval.requested_at, zone),
    });
    return (
      <Pill tone="primary" icon={clockGlyph} aria-label={since}>
        {own.waitingForYou}
      </Pill>
    );
  }
  return (
    <Pill tone="neutral" icon={clockGlyph}>
      {fillWords(own.waitingFor, { approver: approval.approver_name })}
    </Pill>
  );
}
// The note's state in its head (D4 §8): waiting for you since when, waiting for another, approved, rejected, expired or no note.
