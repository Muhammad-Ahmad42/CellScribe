"use client";

import { useEffect, useRef } from "react";

import { fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";

export function useLiveNoteAnnounce(
  note: Note | null,
  meId: string | null,
  words: IssueWords,
  announce: (line: string) => void,
) {
  const previous = useRef<Note["state"] | null>(null);
  useEffect(() => {
    const state = note?.state ?? null;
    const was = previous.current;
    previous.current = state;
    const by = note?.approval?.decided_by;
    if (was !== "waiting" || !by || by.id === meId) return;
    if (state === "approved")
      announce(fillWords(words.own.liveApproved, { name: by.name }));
    if (state === "rejected")
      announce(fillWords(words.own.liveRejected, { name: by.name }));
  }, [note, meId, words, announce]);
}
// D4's live decision (D4 §9): when someone else decides the waiting note, the page says who approved or rejected it.
