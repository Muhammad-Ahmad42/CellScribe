"use client";

import { useEffect } from "react";

const HIDDEN = "[data-aria-hidden='true']:not([inert])";

export function useInertBehind(open: boolean) {
  useEffect(() => {
    if (!open) return undefined;
    let behind: Element[] = [];
    const frame = requestAnimationFrame(() => {
      behind = [...document.querySelectorAll(HIDDEN)];
      behind.forEach((node) => node.setAttribute("inert", ""));
    });
    return () => {
      cancelAnimationFrame(frame);
      behind.forEach((node) => node.removeAttribute("inert"));
    };
  }, [open]);
}
// While a menu is open, makes what Radix hides behind it inert too, so nothing hidden can take focus (B66).
