"use client";

import { useEffect, useRef } from "react";

import type { CountView } from "@/lib/counts";

import { announceCount, type PluralWords } from "./frame-words";

type Settled = { kind: "none" } | { kind: "some"; count: number };

function settledOf(view: CountView): Settled | null {
  if (view.kind === "none") return { kind: "none" };
  if (view.kind === "some") return { kind: "some", count: view.count };
  return null;
}

const countOf = (settled: Settled) =>
  settled.kind === "some" ? settled.count : 0;

export function useCountAnnouncement(
  view: CountView,
  words: PluralWords,
  locale: string,
  say: (message: string) => void,
) {
  const last = useRef<number | null>(null);
  const settled = settledOf(view);
  const count = settled ? countOf(settled) : null;
  useEffect(() => {
    if (count === null) return;
    const before = last.current;
    last.current = count;
    if (before !== null && before !== count) {
      say(announceCount(words, locale, count));
    }
  }, [count, words, locale, say]);
}
// Announces a count once it changes after its first load (C1 §12); a load, a failure or the first answer says nothing.
