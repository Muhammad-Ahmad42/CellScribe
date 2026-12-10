"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

import { type LeaveReason, useUnsavedState } from "@/lib/unsaved";

export function useUnsavedAnswer(asking: LeaveReason | null) {
  const answer = useUnsavedState((state) => state.answer);
  const from = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (asking) from.current = document.activeElement;
  }, [asking]);
  return useCallback(
    (leave: boolean) => {
      answer(leave);
      const back = from.current;
      if (leave || !(back instanceof HTMLElement)) return;
      requestAnimationFrame(() => back.focus({ preventScroll: true }));
    },
    [answer],
  );
}
// The answer to the guard's question; "Stay" and Escape give focus back to what raised it, since the question has no trigger of its own.
