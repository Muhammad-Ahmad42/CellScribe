"use client";

import { useRef, useState } from "react";

import type { ComplaintDraft } from "../schemas/complaint-schema";
import type { ReplyWords } from "../lib/reply-words";
import type { ComplaintStore } from "../store/complaint-store";
import { useComplaintDraft } from "./use-complaint-draft";
import { useComplaintSave } from "./use-complaint-save";
import type { DraftEditing } from "./use-reply-editor";

type EditorOptions = {
  store: ComplaintStore;
  draft: ComplaintDraft | null;
  workspaceId: string;
  words: ReplyWords;
  announce: (message: string) => void;
};

export function useComplaintEditor(options: EditorOptions) {
  const { store, draft: shown, workspaceId, words, announce } = options;
  const write = useComplaintSave(store, workspaceId, words, announce);
  const { saving, problem } = write;
  const editButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const draft = useComplaintDraft(shown);
  const start = () => {
    if (draft.text === null) write.hold();
    const cause = words.editor.changedSave;
    write.setProblem(draft.open() ? { kind: "changed", cause } : null);
    setOpen(true);
  };
  const onCancel = () => {
    setOpen(false);
    requestAnimationFrame(() => editButton.current?.focus());
  };
  const onSave = async (body: string) => {
    if (!(await write.save(body))) return;
    draft.clear();
    onCancel();
  };
  const { text, change: onChange } = draft;
  const form = { saving, problem, onChange, onCancel };
  const editing: DraftEditing | null =
    open && text !== null
      ? { ...form, text, onSave: (body) => void onSave(body) }
      : null;
  return { editing, start, editButton, dirty: draft.dirty, clear: draft.clear };
}
// F8's editor state (F8 §7): text kept after Cancel and as a draft (P35), with its version; focus returns to the Edit button.
