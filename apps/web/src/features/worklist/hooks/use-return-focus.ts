"use client";

import { useLayoutEffect, useRef } from "react";

export function useReturnFocus(open: boolean) {
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement;
  }, [open]);
  return (event: Event) => {
    event.preventDefault();
    const target = opener.current;
    const kept = target instanceof HTMLElement && target.isConnected;
    if (kept && target !== document.body) return target.focus();
    const title = document.querySelector("h1");
    if (!title) return;
    title.tabIndex = -1;
    title.focus();
  };
}
// Where focus goes when a dialog closes (O5 §7): back to what opened it, or to the page's h1 when nothing on the page did.
