"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

export function useReturnFocus(open: boolean): () => void {
  const trigger = useRef<Element | null>(null);
  useLayoutEffect(() => {
    trigger.current = open ? document.activeElement : null;
  }, [open]);
  return useCallback(() => {
    const back = trigger.current;
    if (back instanceof HTMLElement) requestAnimationFrame(() => back.focus());
  }, []);
}
// Remembers the control focused when an overlay opened and gives focus back to it on request, since the overlay is unmounted.
