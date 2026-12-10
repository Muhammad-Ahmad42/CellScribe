"use client";

import { tokens } from "@cellscribe/tokens";
import { useSyncExternalStore } from "react";

const DESKTOP = `(min-width: ${tokens.breakpoint.desktop}px)`;

const media = () =>
  typeof window.matchMedia === "function" ? window.matchMedia(DESKTOP) : null;

function subscribe(listener: () => void) {
  const query = media();
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
}

export function useDesktopPage(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => media()?.matches ?? true,
    () => true,
  );
}
// Whether the page is 1280 wide or more (F7 §4): the detail sits beside the list from there, and opens as a drawer below.
