"use client";

import {
  type FocusEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

import { matchesState } from "./matches-state";

export const FOCUSABLE = "a[href], button, [tabindex]";

export function useFocusThroughSwap(
  holder: RefObject<HTMLElement | null>,
  swapped: boolean,
) {
  const held = useRef<"none" | "loud" | "quiet">("none");
  const quiet = useRef(false);
  useEffect(() => {
    const active = document.activeElement;
    if (!holder.current?.contains(active)) return;
    held.current = matchesState(active, ":focus-visible") ? "loud" : "quiet";
  }, [holder]);
  useLayoutEffect(() => {
    if (!swapped || held.current === "none") return;
    if (document.activeElement !== document.body) return;
    quiet.current = held.current === "quiet";
    holder.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    quiet.current = false;
  }, [swapped, holder]);
  return {
    onFocusCapture: (event: FocusEvent) => {
      if (quiet.current) event.stopPropagation();
      const shown = matchesState(event.target, ":focus-visible");
      held.current = shown ? "loud" : "quiet";
    },
    onBlurCapture: () => {
      held.current = "none";
    },
  };
}
// Keeps focus on a control that is replaced in place, wherever focus is by then; a focus that showed no ring wakes nothing on the new one.
