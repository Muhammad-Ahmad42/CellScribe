"use client";

import { useRef, useState } from "react";

import type { ReplyWords } from "../lib/reply-words";
import type { SaveProblem } from "../lib/save-problem";
import type { Reply } from "../schemas/reply-schema";
import type { ReplyStore } from "../store/reply-store";
import { useReplyDraft } from "./use-reply-draft";
import { useReplySave } from "./use-reply-save";

export interface DraftEditing {
  text: string;
  saving: boolean;
  problem: SaveProblem;
  onChange: (text: string) => void;
  onSave: (text: string) => void;
  onCancel: () => void;
}

type EditorOptions = {
  store: ReplyStore;
  reply: Reply;
  workspaceId: string;
  words: ReplyWords;
  announce: (message: string) => void;
};

export function useReplyEditor(options: EditorOptions) {
  const { store, reply, workspaceId, words, announce } = options;
  const write = useReplySave(store, workspaceId, words, announce);
  const { saving, problem } = write;
  const editButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const draft = useReplyDraft(reply);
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
  return { editing, start, editButton };
}
// F5's editor state (F5 §4.3, §7): text kept after Cancel and as a draft (P35), with its version; focus returns to the Edit button.
