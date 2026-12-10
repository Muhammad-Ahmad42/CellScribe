"use client";

import { useState } from "react";

import { useConfirmLeave, useUnsavedState } from "@/lib/unsaved";

export type Editing =
  | { mode: "new"; cause: string; opener: string }
  | { mode: "edit"; id: string; opener: string };

const focusById = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

export function useActionLibraryEditor() {
  const [editing, setEditing] = useState<Editing | null>(null);
  const confirmLeave = useConfirmLeave();
  const resume = useUnsavedState((state) => state.resume);
  const open = async (next: Editing) => {
    if (editing && !(await confirmLeave("leave"))) return;
    resume();
    setEditing(next);
  };
  const close = (focus: string | null = editing?.opener ?? null) => {
    setEditing(null);
    if (focus) focusById(focus);
  };
  return { editing, open: (next: Editing) => void open(next), close };
}
// Which J13 form is open (J13 §4.2): one at a time, another opened only after the unsaved-changes guard, focus back to its opener.
