"use client";

import { type ComponentProps, createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { DraftEditing } from "../hooks/use-reply-editor";
import type { ComplaintWords } from "../lib/complaints-words";
import type { ComplaintDraft } from "../schemas/complaint-schema";
import { ComplaintDraftText } from "./complaint-draft-text";
import type { ReplyEditor } from "./reply-editor";

const replyEditor = createChunk<ComponentProps<typeof ReplyEditor>>(
  async () => (await import("./reply-editor")).ReplyEditor,
);

type ComplaintDraftBodyProps = {
  draft: ComplaintDraft;
  words: ComplaintWords;
  editing: DraftEditing | null;
};

export function ComplaintDraftBody({
  draft,
  words,
  editing,
}: ComplaintDraftBodyProps) {
  const view = useOpenedPart(replyEditor, {
    open: editing !== null,
    failed: words.reply.editor.openFailed,
    onFailed: () => editing?.onCancel(),
  });
  if (!editing || !view) {
    return draft.body.length ? (
      <ComplaintDraftText blocks={draft.body} />
    ) : (
      <span className="text-text-muted">{words.view.draft.empty}</span>
    );
  }
  const { text, saving, problem, onChange, onSave, onCancel } = editing;
  return createElement(view, {
    ...{ words: words.reply, saving, problem, onChange, onSave, onCancel },
    initial: text,
  });
}
// The draft's text or the editor (F8 §4.2, B69): F5's editor loads as it first opens, over the same text, with F5's words.
