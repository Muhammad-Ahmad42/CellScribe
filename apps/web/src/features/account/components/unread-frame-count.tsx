"use client";

import { useCountRetry, useCountWanted, useFeedFrameCount } from "@/lib/frame";

import { useUnreadCount } from "../hooks/use-unread-count";
import { unreadCountSource } from "../store/unread-count-store";

export function UnreadFrameCount() {
  const view = useUnreadCount(useCountWanted("unread"));
  const retry = useCountRetry(unreadCountSource);
  useFeedFrameCount("unread", view, retry);
  return null;
}
// Fills the frame's unread notifications count (C1 §6) in a membership, fetched again after a failure on the next page.
