"use client";

import { useEffect, useRef } from "react";

export function useGroupFocus(groupId: string | null, ready: boolean) {
  const title = useRef<HTMLHeadingElement>(null);
  const previous = useRef(groupId);
  useEffect(() => {
    if (!ready || previous.current === groupId) return;
    previous.current = groupId;
    title.current?.focus();
  }, [groupId, ready]);
  return title;
}
// Moves focus to the heatmap card's title once another group's rows have loaded (D6 §7), and not on the first load.
