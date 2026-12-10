import { FigureLink } from "@/components/ui/figure-link";
import { Icon } from "@/components/ui/icon";
import { penLineGlyph } from "@/components/ui/icons";

import { fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";
import { NoteFacts } from "./note-facts";

type NoteTextProps = {
  note: Note;
  meId: string | null;
  words: IssueWords;
  onFigure: (factId: string) => void;
};

function authorLine(note: Note, meId: string | null, own: IssueWords["own"]) {
  const { written_by: author } = note;
  if (author.kind === "model") return own.writtenBy;
  return author.user_id && author.user_id === meId
    ? own.editedByYou
    : fillWords(own.editedBy, { name: author.name });
}

export function NoteText({ note, meId, words, onFigure }: NoteTextProps) {
  const { own } = words;
  return (
    <div className="flex flex-col gap-stack-tight">
      <span className="inline-flex items-center gap-stack-tight text-label tracking-label text-text-muted">
        <Icon glyph={penLineGlyph} size="sm" />
        {authorLine(note, meId, own)}
      </span>
      {note.fallback ? (
        <NoteFacts fallback={note.fallback} words={words} onFigure={onFigure} />
      ) : (
        <p className="text-prose">
          {note.body.map((part, index) => {
            if ("text" in part) return part.text;
            if (part.figure.check === "held") return null;
            return (
              <FigureLink
                key={index}
                variant="note"
                className="normal-nums"
                aria-haspopup="dialog"
                aria-label={fillWords(own.figureName, {
                  figure: part.figure.text,
                })}
                onClick={() => onFigure(part.figure.fact_id)}
              >
                {part.figure.text}
              </FigureLink>
            );
          })}
        </p>
      )}
    </div>
  );
}
// The note's text (D4 §4.1; INV · E): the model's sentences under "Written by CellScribe", each checked figure a link to its rows.
