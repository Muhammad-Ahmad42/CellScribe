"use client";

import { type RefObject, useState } from "react";

import { useToast } from "@/lib/toasts";

import { fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import { type SaveProblem, saveProblem } from "../lib/save-problem";
import type { Note } from "../lib/worklist-types";
import type { IssueNoteRead } from "./use-issue-note";
import { useNoteDraft } from "./use-note-draft";

type EditOptions = {
  words: IssueWords;
  read: IssueNoteRead;
  editButton: RefObject<HTMLButtonElement | null>;
  announce: (line: string) => void;
  onStart: () => void;
};

export function noteToText(note: Note): string {
  const text = note.body.map((part) => {
    if ("text" in part) return part.text;
    return part.figure.check === "held" ? "" : part.figure.text;
  });
  return text.join("");
}

export function useNoteEdit(options: EditOptions) {
  const { words, read, editButton, announce, onStart } = options;
  const { show } = useToast();
  const [text, setText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<SaveProblem | null>(null);
  const draft = useNoteDraft(read.resource.data, text);
  const close = () => {
    draft.clear();
    setText(null);
    setProblem(null);
    requestAnimationFrame(() => editButton.current?.focus());
  };
  const start = (note: Note) => {
    read.pin.hold();
    onStart();
    setText(noteToText(note));
    setProblem(draft.open(note) ? { kind: "changed" } : null);
  };
  const save = async (next: string) => {
    if (saving) return;
    setSaving(true);
    const outcome = await read.save(next);
    const conflict = !outcome.ok && outcome.error.kind === "conflict";
    if (conflict) await read.pin.advance();
    if (!outcome.ok) setProblem(saveProblem(outcome.error, words));
    setSaving(false);
    if (!outcome.ok) return;
    close();
    show({ tone: "status", message: words.own.saved });
    const check = outcome.data?.number_check;
    if (!check) return;
    const { matched, total } = check;
    announce(fillWords(words.own.savedAnnounce, { matched, total }));
  };
  const shown = text === null ? null : (draft.typed ?? text);
  const { change } = draft;
  return { text: shown, saving, problem, start, change, cancel: close, save };
}
// Editing the note (D4 §7): pinned to the version opened, kept as a draft (P35); a 412 keeps the text and moves the pin.
