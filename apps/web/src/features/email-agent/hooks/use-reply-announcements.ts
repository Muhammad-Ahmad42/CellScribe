"use client";

import { useEffect, useState } from "react";

import { replyAnnouncement } from "../lib/reply-announcement";
import type { ReplyWords } from "../lib/reply-words";
import type { ReplyStore } from "../store/reply-store";

export function useReplyAnnouncements(
  store: ReplyStore,
  userId: string | null,
  words: ReplyWords["announce"],
) {
  const [message, announce] = useState("");
  useEffect(
    () =>
      store.subscribe((state, previous) => {
        const before = previous.resource.data;
        const after = state.resource.data;
        if (!before || !after || before === after) return;
        const next = replyAnnouncement(before, after, userId, words);
        if (next) announce(next);
      }),
    [store, userId, words],
  );
  return { message, announce };
}
// F5's one polite live region (F5 §12): what the person saved, and what others decided, edited or sent while the page is open.
