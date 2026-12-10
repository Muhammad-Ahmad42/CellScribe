"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { useFrameCount } from "@/lib/frame";
import { useLiveStatus } from "@/lib/realtime";

import type { FrameWords } from "./frame-words";
import { useCountAnnouncement } from "./use-count-announcement";

function usePausedAnnouncement(words: FrameWords, say: (text: string) => void) {
  const { paused } = useLiveStatus();
  const was = useRef(paused);
  useEffect(() => {
    if (was.current === paused) return;
    was.current = paused;
    say(paused ? words.pausedAnnounce : words.resumedAnnounce);
  }, [paused, words, say]);
}

export function FrameAnnouncer({ words }: { words: FrameWords }) {
  const [message, setMessage] = useState({ text: "", turn: 0 });
  const say = useCallback(
    (text: string) => setMessage(({ turn }) => ({ text, turn: turn + 1 })),
    [],
  );
  const { locale, announce } = words;
  useCountAnnouncement(
    useFrameCount("approvals"),
    announce.approvals,
    locale,
    say,
  );
  useCountAnnouncement(useFrameCount("unread"), announce.unread, locale, say);
  usePausedAnnouncement(words, say);
  return (
    <VisuallyHidden role="status" aria-live="polite">
      <span key={message.turn}>{message.text}</span>
    </VisuallyHidden>
  );
}
// The frame's one polite live region (C1 §12): changed counts after the first load, and the stream pausing and coming back.
