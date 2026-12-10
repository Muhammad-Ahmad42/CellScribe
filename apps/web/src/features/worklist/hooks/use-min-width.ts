"use client";

import { tokens } from "@cellscribe/tokens";
import { useSyncExternalStore } from "react";

type Breakpoint = keyof typeof tokens.breakpoint;

function media(name: Breakpoint) {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return null;
  }
  return window.matchMedia(`(min-width: ${tokens.breakpoint[name]}px)`);
}

export function useMinWidth(name: Breakpoint): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = media(name);
      query?.addEventListener("change", listener);
      return () => query?.removeEventListener("change", listener);
    },
    () => media(name)?.matches ?? true,
    () => true,
  );
}
// Whether the page is at least a breakpoint wide (05 §6.2): O16 sits beside the table from desktop, O15 and O16 are sheets below tablet.
