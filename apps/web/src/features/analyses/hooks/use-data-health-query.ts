"use client";

import {
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import { useCallback, useMemo } from "react";

export const DATA_HEALTH_FROM = ["setup", "new-analysis"] as const;

const QUERY = {
  from: parseAsStringLiteral(DATA_HEALTH_FROM),
  exclude: parseAsArrayOf(parseAsInteger),
  q: parseAsString,
};

export function useDataHealthQuery() {
  const [query, setQuery] = useQueryStates(QUERY, { history: "replace" });
  const { exclude } = query;
  const excluded = useMemo(() => exclude ?? [], [exclude]);
  const leaveOut = useCallback(
    (cellId: number, out: boolean) => {
      const rest = excluded.filter((each) => each !== cellId);
      const next = out ? [...rest, cellId] : rest;
      void setQuery({ exclude: next.length ? next : null });
    },
    [excluded, setQuery],
  );
  const includeAll = useCallback(
    () => void setQuery({ exclude: null }),
    [setQuery],
  );
  const search = useCallback(
    (text: string) => void setQuery({ q: text.trim() || null }),
    [setQuery],
  );
  return {
    from: query.from,
    excluded,
    find: query.q ?? "",
    leaveOut,
    includeAll,
    search,
  };
}
// E4's address (E4 §6): where it was opened from, the cells left out and the cell search, each written back with history replaced.
