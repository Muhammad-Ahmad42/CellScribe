"use client";

import { tokens } from "@cellscribe/tokens";
import { useSyncExternalStore } from "react";

const MOTION_AND_WIDTH = `(min-width: ${tokens.breakpoint.tablet}px) and (prefers-reduced-motion: no-preference)`;
const LESS_TRANSPARENCY = "(prefers-reduced-transparency: reduce)";

type Connection = EventTarget & { saveData?: boolean };

function connection(): Connection | undefined {
  return (navigator as Navigator & { connection?: Connection }).connection;
}

function onImage(): boolean {
  return document.documentElement.dataset.theme === "dark";
}

export function ambientVideoAllowed(): boolean {
  return (
    window.matchMedia(MOTION_AND_WIDTH).matches &&
    !window.matchMedia(LESS_TRANSPARENCY).matches &&
    connection()?.saveData !== true &&
    onImage()
  );
}

function subscribe(notify: () => void): () => void {
  const queries = [MOTION_AND_WIDTH, LESS_TRANSPARENCY].map((query) =>
    window.matchMedia(query),
  );
  const theme = new MutationObserver(notify);
  queries.forEach((query) => query.addEventListener("change", notify));
  connection()?.addEventListener("change", notify);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => {
    queries.forEach((query) => query.removeEventListener("change", notify));
    connection()?.removeEventListener("change", notify);
    theme.disconnect();
  };
}

export function useAmbientVideo(): boolean {
  return useSyncExternalStore(subscribe, ambientVideoAllowed, () => false);
}
// Whether the ambient video may load: a wide screen, no reduced motion or transparency, no data saver, Midnight glass.
