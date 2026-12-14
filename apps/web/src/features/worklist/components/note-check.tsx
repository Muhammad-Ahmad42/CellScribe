import { Banner } from "@/components/ui/banner";
import { circleCheckGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import { fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";

export function NoteCheck({ note, words }: { note: Note; words: IssueWords }) {
  const { own } = words;
  const { matched, total, mismatches } = note.number_check;
  const line = fillWords(own.checkLine, { matched, total });
  const held = mismatches.map((item) =>
    item.source_value === null
      ? fillWords(own.heldBackNoRow, { figure: item.figure })
      : fillWords(own.heldBack, {
          figure: item.figure,
          value: item.source_value,
        }),
  );
  return (
    <Banner
      compact
      tone={held.length ? "warning" : "info"}
      icon={held.length ? triangleAlertGlyph : circleCheckGlyph}
    >
      <strong className="font-semibold">{own.checkLead}</strong>{" "}
      {held.length ? `${line}. ${held.join(" ")}` : line}
    </Banner>
  );
}
// The note's number check (D4 §4.1, §8): code's own banner, "5 of 5 figures match the source rows", or each figure held back.
