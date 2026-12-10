"use client";

import { type RefObject, useEffect, useRef } from "react";

const RADIOS = "[role=radio]";

export function focusReason(group: HTMLElement | null) {
  const radios = group?.querySelectorAll<HTMLElement>(RADIOS);
  const checked = group?.querySelector<HTMLElement>(
    `${RADIOS}[aria-checked=true]`,
  );
  (checked ?? radios?.[0])?.focus();
}

export function useFirstFocus(
  group: RefObject<HTMLElement | null>,
  ready: boolean,
) {
  const holder = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const dialog = holder.current;
    if (!ready || !dialog) return;
    holder.current = null;
    if (document.activeElement === dialog) focusReason(group.current);
  }, [group, ready]);
  return (event: Event) => {
    event.preventDefault();
    if (group.current?.querySelector(RADIOS)) return focusReason(group.current);
    const dialog = event.target as HTMLElement;
    holder.current = dialog;
    dialog.focus();
  };
}
// O7's first focus (O7 §12): the pressed or first chip; while the reasons load the dialog holds it, unless the person moves on.
