"use client";

import { useRef, useState } from "react";

import { useUnsaved } from "@/lib/unsaved";

import type { NoteSaveArgs } from "./use-cover-note-save";
import { useCoverNoteSave } from "./use-cover-note-save";

export type { NoteProblem } from "./use-cover-note-save";

export function useCoverNoteEditor(args: Omit<NoteSaveArgs, "onSaved">) {
  const editButton = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState<string | null>(null);
  const [opened, setOpened] = useState("");
  useUnsaved(text !== null && text !== opened);
  const close = () => {
    setText(null);
    write.clear();
    requestAnimationFrame(() => editButton.current?.focus());
  };
  const write = useCoverNoteSave({ ...args, onSaved: close });
  const start = (shown: string) => {
    write.hold();
    setOpened(shown);
    setText(shown);
  };
  const editing =
    text === null
      ? null
      : {
          text,
          saving: write.saving,
          problem: write.problem,
          onChange: setText,
        };
  return { editing, editButton, start, close, save: write.save };
}
// G3's cover note editor (G3 §7): opened in place on the shown text, the unsaved-changes guard while it differs, focus back on Edit.
