"use client";

import { useQueryStates } from "nuqs";
import { useCallback } from "react";

import { SESSION_QUERY } from "../lib/session-query";

export function useFieldSessionQuery() {
  const [query, set] = useQueryStates(SESSION_QUERY, { history: "replace" });
  const showTable = useCallback(
    (table: boolean) => void set({ view: table ? "table" : null }),
    [set],
  );
  const pick = useCallback((id: string) => void set({ point: id }), [set]);
  return { table: query.view === "table", point: query.point, showTable, pick };
}
// K14's address state (K14 §1, §7): the view in `?view=` and the picked point in `?point=`, defaults left out.
