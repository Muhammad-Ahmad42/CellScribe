"use client";

import { useCallback, useEffect, useRef } from "react";

import type { Report } from "../schemas/report-schema";

function titleOf(id: string): HTMLElement | null {
  const rows = document.querySelectorAll<HTMLElement>(`[data-report="${id}"]`);
  const titles = [...rows].map((row) =>
    row.querySelector<HTMLElement>("[data-report-title]"),
  );
  return titles.find((title) => title && title.offsetParent !== null) ?? null;
}

export function useFocusNewReport(items: readonly Report[] | null) {
  const wanted = useRef<string | null>(null);
  useEffect(() => {
    const id = wanted.current;
    if (!id || !items?.some((item) => item.id === id)) return;
    wanted.current = null;
    titleOf(id)?.focus();
  }, [items]);
  return useCallback((id: string) => {
    wanted.current = id;
  }, []);
}
// Focus moves to a new report's title once its row shows (G1 §9), when O10 has created it and the list has reloaded.
