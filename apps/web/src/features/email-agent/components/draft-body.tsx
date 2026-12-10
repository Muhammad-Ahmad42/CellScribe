"use client";

import { type ComponentProps, createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { DraftEditing } from "../hooks/use-reply-editor";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import type { ReplyEditor } from "./reply-editor";
import { ReplyFallback } from "./reply-fallback";
import { ReplyText } from "./reply-text";

const replyEditor = createChunk<ComponentProps<typeof ReplyEditor>>(
  async () => (await import("./reply-editor")).ReplyEditor,
);

type DraftBodyProps = {
  draft: Reply["draft"];
  words: ReplyWords;
  editing: DraftEditing | null;
  onFigure: (factId: string, trigger: HTMLElement) => void;
};

export function DraftBody({ draft, words, editing, onFigure }: DraftBodyProps) {
  const view = useOpenedPart(replyEditor, {
    open: editing !== null,
    failed: words.editor.openFailed,
    onFailed: () => editing?.onCancel(),
  });
  const shown = (
    <>
      {draft.fallback ? (
        <ReplyFallback
          fallback={draft.fallback}
          words={words.draft}
          onFigure={onFigure}
        />
      ) : null}
      {draft.body.length ? (
        <ReplyText
          blocks={draft.body}
          figureName={words.draft.figureName}
          onFigure={onFigure}
        />
      ) : null}
    </>
  );
  if (!editing || !view) return shown;
  const { text, saving, problem, onChange, onSave, onCancel } = editing;
  const initial = text;
  return createElement(view, {
    ...{ initial, words, saving, problem, onChange, onSave, onCancel },
  });
}
// The draft's text (F5 §4.1, §4.3, B69): the fallback and every block there is, or the editor, loaded when first opened over the same text.
