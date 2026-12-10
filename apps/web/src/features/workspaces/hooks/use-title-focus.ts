"use client";

import { useEffect } from "react";

export function useTitleFocus() {
  useEffect(() => {
    const title = document.querySelector<HTMLElement>("main h1");
    title?.setAttribute("tabindex", "-1");
    title?.focus({ preventScroll: true });
  }, []);
}
// Moves focus to the page's h1 on arrival (B1 to B4), so a screen reader starts at the title and Tab goes on to the first control.
