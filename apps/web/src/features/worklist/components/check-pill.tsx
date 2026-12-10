import { circleCheckGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { fillWords } from "../lib/format-figures";
import type { NoteListItem } from "../lib/worklist-types";
import type { RunNotesWords } from "../lib/worklist-words";

export function CheckPill({
  note,
  words,
}: {
  note: NoteListItem;
  words: RunNotesWords;
}) {
  const { matched, total, held_back: held } = note.number_check;
  const text = fillWords(words.own.match, { matched, total });
  return held > 0 ? (
    <Pill tone="warning" icon={triangleAlertGlyph}>
      {text}
    </Pill>
  ) : (
    <Pill tone="success" icon={circleCheckGlyph}>
      {text}
    </Pill>
  );
}
// A note's number check in a list (E6 §4): "5 of 5 match" in success, or in warning when a figure is held back.
