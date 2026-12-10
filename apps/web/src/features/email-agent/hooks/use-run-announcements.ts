"use client";

import { useEffect, useState } from "react";

import { runAnnouncement } from "../lib/run-announcement";
import type { RunWords } from "../lib/run-words";
import type { AgentRunStore } from "../store/agent-run-store";

export function useRunAnnouncements(
  store: AgentRunStore,
  userId: string | null,
  words: RunWords,
) {
  const [message, announce] = useState("");
  useEffect(
    () =>
      store.subscribe((state, previous) => {
        const before = previous.resource.data;
        const after = state.resource.data;
        if (!before || !after || before === after) return;
        const next = runAnnouncement(before, after, userId, words);
        if (next) announce(next);
      }),
    [store, userId, words],
  );
  return message;
}
// F3's one polite live region (F3 §12): what changed in the run while the page is open, said once; nothing on the first load.
