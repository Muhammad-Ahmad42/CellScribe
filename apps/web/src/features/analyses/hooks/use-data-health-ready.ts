"use client";

import { useEffect, useRef } from "react";

import { fillTemplate } from "@/lib/format";

import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";

export function useDataHealthReady(
  load: LoadHealth | null,
  words: LoadHealthWords,
  onHeard: (line: string) => void,
) {
  const before = useRef<LoadHealth["state"] | null>(null);
  const state = load?.state ?? null;
  const score = load?.health_score ?? null;
  useEffect(() => {
    const was = before.current;
    before.current = state;
    if (was === "checking" && state && state !== "checking" && score !== null) {
      onHeard(fillTemplate(words.live.ready, { score }));
    }
  }, [state, score, words, onHeard]);
}
// E4's one polite line when the check ends (E4 §12): "Data health ready: {score} of 100." the moment the load stops being checked.
