"use client";

import { useState } from "react";

import { useDraft } from "@/lib/drafts";
import { useUnsaved } from "@/lib/unsaved";

import type { Note } from "../lib/worklist-types";
import { noteDraftSchema } from "../schemas/note-edit-schema";

export function useNoteDraft(note: Note | null, text: string | null) {
  const draft = useDraft(note && `note ${note.id}`, noteDraftSchema);
  const [version, setVersion] = useState(0);
  const [typed, setTyped] = useState<string | null>(null);
  useUnsaved(text !== null && typed !== null && typed !== text);
  const open = (opened: Note): boolean => {
    const kept = draft.saved;
    setTyped(kept?.text ?? null);
    setVersion(opened.version);
    return kept !== null && kept.version !== opened.version;
  };
  const change = (next: string) => {
    setTyped(next);
    draft.keep({ text: next, version });
  };
  const clear = () => {
    setTyped(null);
    draft.drop();
  };
  return { typed, open, change, clear };
}
// What the person typed in D4's editor (P35): kept as a draft with the version it began on, and held by the guard while it differs.
