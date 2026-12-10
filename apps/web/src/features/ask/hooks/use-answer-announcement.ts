"use client";

import { useState } from "react";

import type { AskWords } from "../lib/ask-words";
import type { QuestionEntry } from "../store/ask-store";

type Heard = { key: string | null; waiting: boolean; line: string };

function lineOf(entry: QuestionEntry, words: AskWords["announce"]) {
  const status = entry.answer?.status;
  if (status === "answered") return words.ready;
  if (status === "facts_only") return words.held;
  if (status === "not_enough_data") return words.notEnough;
  return "";
}

export function useAnswerAnnouncement(
  entry: QuestionEntry | null,
  words: AskWords["announce"],
): string {
  const [heard, setHeard] = useState<Heard>({
    key: null,
    waiting: false,
    line: "",
  });
  const key = entry?.key ?? null;
  const waiting = Boolean(
    entry?.sending || entry?.answer?.status === "running",
  );
  if (key !== heard.key || waiting !== heard.waiting) {
    const finished = key === heard.key && heard.waiting && !waiting && entry;
    setHeard({ key, waiting, line: finished ? lineOf(entry, words) : "" });
  }
  return heard.line;
}
// The one polite line D11 speaks per answer (D11 §12): "Answer ready", "Answer held back" or "Not enough data to answer", once.
