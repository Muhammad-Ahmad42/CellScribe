"use client";

import { useId } from "react";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { displayName, fillTemplate } from "@/lib/format";

import type { useCoverNoteEditor } from "../hooks/use-cover-note-editor";
import { heldFigure } from "../lib/compliance-actions";
import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePack } from "../schemas/compliance-pack-schema";
import { ComplianceNoteActions } from "./compliance-note-actions";
import { ComplianceNoteEditor } from "./compliance-note-editor";
import { ComplianceNoteFacts } from "./compliance-note-facts";
import { ComplianceNoteText } from "./compliance-note-text";

type ComplianceNoteCardProps = {
  pack: CompliancePack;
  words: ComplianceWords;
  editor: ReturnType<typeof useCoverNoteEditor>;
  busy: boolean;
  onSubmit: () => void;
  onApprove: () => void;
  onReject: () => void;
};

export function ComplianceNoteCard(props: ComplianceNoteCardProps) {
  const { pack, words, editor, busy } = props;
  const note = pack.cover_note;
  const headingId = useId();
  if (!note) return null;
  const held = heldFigure(pack);
  const mismatch = note.number_check.mismatches[0];
  const author =
    note.written_by.kind === "model"
      ? fillTemplate(words.note.writtenBy, {
          name: displayName(note.written_by.name),
        })
      : words.note.editedByYou;
  const shown = note.body
    .map((each) => {
      if ("text" in each) return each.text;
      return each.figure.check === "held" ? "" : each.figure.text;
    })
    .join("");
  return (
    <Card
      asChild
      tone="accent"
      padding="screen"
      className="flex flex-col gap-card-loose"
    >
      <section aria-labelledby={headingId}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id={headingId} className="text-card-heading font-semibold">
            {words.note.title}
          </h2>
          <span className="text-meta text-text-muted">{author}</span>
        </div>
        {held ? (
          <Banner tone="warning" icon={triangleAlertGlyph}>
            <strong className="font-semibold">{words.note.heldLead}</strong>{" "}
            {fillTemplate(words.note.held, {
              matched: held.matched,
              total: held.total,
              figure: mismatch?.figure ?? "",
              source: mismatch?.source_value ?? "",
            })}
          </Banner>
        ) : null}
        {editor.editing ? (
          <ComplianceNoteEditor
            {...editor.editing}
            words={words}
            onSave={editor.save}
            onCancel={editor.close}
          />
        ) : (
          <>
            <ComplianceNoteText body={note.body} />
            <ComplianceNoteFacts note={note} words={words} />
            <ComplianceNoteActions
              pack={pack}
              words={words}
              busy={busy}
              editRef={editor.editButton}
              onEdit={() => editor.start(shown)}
              onSubmit={props.onSubmit}
              onApprove={props.onApprove}
              onReject={props.onReject}
            />
          </>
        )}
      </section>
    </Card>
  );
}
// G3's Cover note card (G3 §4): the note with its number check, Data used and Not checked, edited in place, and the pack's actions.
