"use client";

import { type ComponentProps, createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import { type NoteFlowOptions, useNoteFlows } from "../hooks/use-note-flows";
import { bindApproval } from "../lib/bound-approval";
import { NoteAbsent } from "./note-absent";
import { NoteActions } from "./note-actions";
import { NoteCard } from "./note-card";
import { NoteCheck } from "./note-check";
import type { NoteEditor } from "./note-editor";
import { NoteMeta } from "./note-meta";
import { NoteSkeleton } from "./note-skeleton";
import { NoteText } from "./note-text";
import type { RejectNoteDialog } from "./reject-note-dialog";
import { SuggestedActionsCard } from "./suggested-actions-card";

const noteEditor = createChunk<ComponentProps<typeof NoteEditor>>(
  async () => (await import("./note-editor")).NoteEditor,
);

const rejectDialog = createChunk<ComponentProps<typeof RejectNoteDialog>>(
  async () => (await import("./reject-note-dialog")).RejectNoteDialog,
);

export type IssueNotePanelProps = NoteFlowOptions & {
  zone: string;
  onFigure: (factId: string) => void;
};

export function IssueNotePanel(props: IssueNotePanelProps) {
  const { workspaceId, zone, words, rejectWords, onFigure } = props;
  const flows = useNoteFlows(props);
  const { read, edit, approve, reject, ticks, editButton } = flows;
  const editorView = useOpenedPart(noteEditor, {
    open: edit.text !== null,
    failed: words.own.editorFailed,
    onFailed: edit.cancel,
  });
  const rejectView = useOpenedPart(rejectDialog, {
    open: reject.open,
    failed: rejectWords.openFailed,
    onFailed: reject.close,
  });
  const note = read.resource.data;
  if (!props.issue.note_id) return <NoteAbsent words={words} />;
  if (read.resource.status === "error") {
    return (
      <PartError
        title={words.own.noteError}
        error={read.resource.error}
        access={words.states}
        onRetry={read.retry}
      />
    );
  }
  if (!note) return <NoteSkeleton />;
  const bound = bindApproval(note);
  const editor =
    edit.text === null ? null : editorView ? (
      createElement(
        editorView,
        {
          text: edit.text,
          words,
          saving: edit.saving,
          problem: edit.problem,
          latest: (
            <NoteText
              note={note}
              meId={flows.meId}
              words={words}
              onFigure={onFigure}
            />
          ),
          onChange: edit.change,
          onSave: (text: string) => void edit.save(text),
          onCancel: edit.cancel,
        },
        <NoteCheck key="check" note={note} words={words} />,
        <NoteMeta key="meta" note={note} words={words} />,
      )
    ) : (
      <NoteSkeleton bare />
    );
  const actions = (
    <NoteActions
      note={note}
      words={words}
      approving={approve.approving}
      editRef={editButton}
      rejectRef={flows.rejectButton}
      onApprove={() => (bound ? void approve.approve(bound) : undefined)}
      onEdit={() => edit.start(note)}
      onReject={reject.show}
    />
  );
  return (
    <>
      <NoteCard
        note={note}
        meId={flows.meId}
        zone={zone}
        words={words}
        banner={flows.banner}
        editor={editor}
        actions={actions}
        decisionRef={flows.decisionRef}
        onFigure={onFigure}
      />
      {note.state === "none" ? null : (
        <SuggestedActionsCard
          workspaceId={workspaceId}
          note={note}
          words={words}
          selected={ticks.selected}
          onToggle={ticks.toggle}
        />
      )}
      {reject.mounted && rejectView
        ? createElement(rejectView, { flow: reject, words: rejectWords })
        : null}
    </>
  );
}
// D4's aside (D4 §4.1; P155, B69): the note's own read with its approval, edit, reject and ticks, and the suggested actions.
