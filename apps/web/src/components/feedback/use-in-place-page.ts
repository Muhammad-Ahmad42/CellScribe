"use client";

import { type RefObject, useEffect } from "react";

export function useInPlacePage(
  ref: RefObject<HTMLElement | null>,
  documentTitle: string,
) {
  useEffect(() => {
    const heading = ref.current?.querySelector("h1");
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [ref]);
  useEffect(() => {
    document.title = documentTitle;
  }, [documentTitle]);
}
// A page shown in place of another (A8, A9): focus moves to its heading and the document takes its title.
