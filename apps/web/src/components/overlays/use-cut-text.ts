"use client";

import { useRef, useState } from "react";

const CONTROL = "a[href], button, [role], [tabindex]";

const isCut = (element: HTMLElement | null) =>
  element !== null && element.scrollWidth > element.clientWidth;

function focusedByCode(element: HTMLElement | null): boolean {
  const control = element?.closest(CONTROL);
  if (!control || control !== document.activeElement) return false;
  try {
    return !control.matches(":hover, :focus-visible");
  } catch {
    return false;
  }
}

export function useCutText<Element extends HTMLElement = HTMLSpanElement>() {
  const text = useRef<Element>(null);
  const [open, setOpen] = useState(false);
  const ask = (next: boolean) => setOpen(next && isCut(text.current));
  const onOpenChange = (next: boolean) =>
    ask(next && !focusedByCode(text.current));
  return { text, ask, tip: { open, onOpenChange } };
}
// A Tooltip's open state for text cut short (C1 §12, B58): measured when asked to open, and not for a focus the person did not move.
