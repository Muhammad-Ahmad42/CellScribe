"use client";

import { useCallback, useState } from "react";

function isStacked(row: HTMLElement): boolean {
  const [first, last] = [row.firstElementChild, row.lastElementChild];
  if (!first || !last || first === last) return false;
  return (
    last.getBoundingClientRect().top >= first.getBoundingClientRect().bottom
  );
}

export function useStacked() {
  const [stacked, setStacked] = useState(false);
  const row = useCallback((element: HTMLElement | null) => {
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => setStacked(isStacked(element));
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { row, stacked };
}
// Whether a wrapping row's last column sits under its first (D4 §10), measured as the row resizes.
