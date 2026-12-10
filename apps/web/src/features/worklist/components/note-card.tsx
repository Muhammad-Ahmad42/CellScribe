import type { ReactNode, Ref } from "react";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { NoteBanner } from "../hooks/use-note-approve";
import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";
import { NoteCheck } from "./note-check";
import { NoteDecisionLine } from "./note-decision-line";
import { NoteMeta } from "./note-meta";
import { NoteStatePill } from "./note-state-pill";
import { NoteText } from "./note-text";

export const NOTE_SECTION = "issue-note";

type NoteCardProps = {
  note: Note;
  meId: string | null;
  zone: string;
  words: IssueWords;
  banner: NoteBanner;
  editor: ReactNode;
  actions: ReactNode;
  decisionRef: Ref<HTMLParagraphElement>;
  onFigure: (factId: string) => void;
};

export function NoteCard({
  note,
  meId,
  zone,
  words,
  banner,
  editor,
  actions,
  decisionRef,
  onFigure,
}: NoteCardProps) {
  const { own } = words;
  const decided =
    note.state === "approved" ||
    note.state === "rejected" ||
    note.state === "expired";
  return (
    <Card
      asChild
      tone="accent"
      padding="screen"
      className="flex flex-col gap-card-loose"
    >
      <section
        id={NOTE_SECTION}
        tabIndex={-1}
        aria-label={own.note}
        className="outline-none"
      >
        <CardHead title={own.note}>
          <NoteStatePill note={note} zone={zone} words={words} />
        </CardHead>
        {banner ? (
          <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
            <strong className="font-semibold">
              {banner === "decided" ? own.decidedLead : own.changedLead}
            </strong>{" "}
            {banner === "decided" ? own.decidedLine : own.changedLatest}
          </Banner>
        ) : null}
        {note.state === "none" ? (
          <p className="text-secondary">
            {note.none_reason === "minor" ? own.minorLine : own.noNoteLine}
          </p>
        ) : editor ? (
          editor
        ) : (
          <>
            <NoteText
              note={note}
              meId={meId}
              words={words}
              onFigure={onFigure}
            />
            <NoteCheck note={note} words={words} />
            <NoteMeta note={note} words={words} />
            {decided ? (
              <div className="flex flex-col gap-2 border-t border-border pt-card-actions">
                <NoteDecisionLine
                  ref={decisionRef}
                  note={note}
                  meId={meId}
                  zone={zone}
                  words={words}
                />
                <span className="text-meta text-text-muted">{own.hint}</span>
              </div>
            ) : (
              actions
            )}
          </>
        )}
      </section>
    </Card>
  );
}
// D4's Note (D4 §4.1, §4.3, §8): the model's text apart from code's check and sources, then its actions, the editor or the decision.
