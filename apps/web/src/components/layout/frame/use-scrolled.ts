"use client";

import { useSyncExternalStore } from "react";

function subscribe(changed: () => void) {
  window.addEventListener("scroll", changed, { passive: true });
  return () => window.removeEventListener("scroll", changed);
}

const scrolled = () => window.scrollY > 0;
const onServer = () => false;

export function useScrolled(): boolean {
  return useSyncExternalStore(subscribe, scrolled, onServer);
}
// Whether the page has scrolled under the sticky top bar, which turns it to glass (C1 §4.2).
