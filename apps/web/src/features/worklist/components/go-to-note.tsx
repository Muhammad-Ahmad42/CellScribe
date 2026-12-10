"use client";

import { Button } from "@/components/ui/button";

import type { IssueWords } from "../lib/issue-words";
import { NOTE_SECTION } from "./note-card";

function goToNote() {
  const note = document.getElementById(NOTE_SECTION);
  note?.focus({ preventScroll: true });
  note?.scrollIntoView({ block: "start" });
}

export function GoToNote({ words }: { words: IssueWords }) {
  return (
    <Button
      kind="tertiary"
      size="sm"
      className="-ms-3 self-start text-text underline"
      onClick={goToNote}
    >
      {words.own.goToNote}
    </Button>
  );
}
// "Go to the note" (D4-Q4), where the columns stack: moves to the note, which holds the page's main actions.
