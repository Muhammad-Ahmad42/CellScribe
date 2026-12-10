"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import {
  SITES_CELL_QUERY,
  SITES_QUERY,
  type SitesQuery,
  sitesFiltersOf,
} from "../lib/sites-query";
import type { Rat } from "../schemas/sites-schema";
import { SITES_PAGE_SIZE } from "../store/sites-store";

const CLEARED = { q: null, rat: null, region: null, cluster: null };

export function useSitesQuery() {
  const [query, setQuery] = useQueryStates(SITES_QUERY, { history: "replace" });
  const [opened, setOpened] = useQueryStates(SITES_CELL_QUERY, {
    history: "push",
  });
  const { q, rat, region, cluster } = query;
  const filters = useMemo(
    () => sitesFiltersOf({ q, rat, region, cluster }, SITES_PAGE_SIZE),
    [q, rat, region, cluster],
  );
  const set = useCallback(
    (next: Partial<SitesQuery>) => void setQuery(next),
    [setQuery],
  );
  return {
    filters,
    view: { q, rat, region, cluster },
    filtered: Boolean(q || rat || region || cluster),
    cell: opened.cell,
    search: (value: string) => set({ q: value.trim() || null }),
    chooseRat: (value: Rat | null) => set({ rat: value }),
    chooseRegion: (value: string | null) => set({ region: value }),
    chooseCluster: (value: string | null) => set({ cluster: value }),
    clearSearch: () => set({ q: null }),
    clear: () => set(CLEARED),
    open: (cellId: number) => void setOpened({ cell: cellId }),
    close: () => void setOpened({ cell: null }),
  };
}

export type SitesQueryView = ReturnType<typeof useSitesQuery>;
// J9's search, filters and opened cell in the address (J9 §1, §7): replaced as they change; ?cell= pushed so Back closes the editor.
