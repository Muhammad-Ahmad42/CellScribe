"use client";

import { useEffect, useRef } from "react";

function focusPageTitle() {
  if (document.activeElement !== document.body) return;
  const title = document.querySelector<HTMLElement>("main h1");
  if (!title) return;
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
}

export function useFocusAfterRetry(onRetry: () => void): () => void {
  const retried = useRef(false);
  useEffect(() => {
    const asked = retried;
    return () => {
      if (asked.current) requestAnimationFrame(focusPageTitle);
    };
  }, []);
  return () => {
    retried.current = true;
    onRetry();
  };
}
// After Retry takes its own button away, focus goes to the page's h1 rather than nowhere (06 §9).
