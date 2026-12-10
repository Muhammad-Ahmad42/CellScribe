"use client";

import { useEffect, useRef } from "react";

import { fill } from "../lib/verification-figures";
import type { ChangeDetail } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

export function useVerdictAnnounce(
  change: ChangeDetail | null,
  words: VerificationWords,
  announce: (line: string) => void,
) {
  const seen = useRef<{ latest: string | null; running: boolean } | null>(null);
  const latest = change?.verifications[0] ?? null;
  const running = Boolean(change?.running);
  useEffect(() => {
    if (!change) return;
    const before = seen.current;
    seen.current = { latest: latest?.id ?? null, running };
    if (!before?.running || running || !latest) return;
    if (latest.id === before.latest) return;
    const verdict = words.states[latest.verdict];
    announce(fill(words.liveNewVerdict, { verdict }));
  }, [change, latest, running, words, announce]);
}
// Says "New verdict: {verdict}" in the live region when a running comparison ends with a new latest verdict (D10 §7, §12).
