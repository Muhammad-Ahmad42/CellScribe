"use client";

import { useEffect, useRef } from "react";

export function useHeadingFocus(state: string, active = true) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    const heading = ref.current?.querySelector("h1");
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [state, active]);
  return ref;
}
// Moves focus to the first h1 inside the returned container when the state settles, so a screen reader hears the page's title first.
