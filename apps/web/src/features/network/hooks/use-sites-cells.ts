"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { CellFilters } from "../schemas/sites-schema";
import {
  createSitesGroupsStore,
  createSitesListStore,
  createSitesMoreStore,
  showMoreSites,
  sitesListKey,
} from "../store/sites-store";

export function useSitesCells(workspaceId: string, filters: CellFilters) {
  const name = sitesListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, createSitesMoreStore);
  const list = useScopedStore(name, () =>
    createSitesListStore(workspaceId, filters),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  useLiveEvent(["reset"], () => {
    void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => void showMoreSites(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { key: name, store: list, resource, more: moreState, ...actions };
}

export function useSitesGroups(workspaceId: string) {
  const store = useScopedStore(`network.sites.groups:${workspaceId}`, () =>
    createSitesGroupsStore(workspaceId),
  );
  useEffect(() => {
    if (store.getState().resource.status === "idle") openStore(store);
  }, [store]);
  return useStore(store, (state) => state.resource.data) ?? [];
}

export type SitesCellsView = ReturnType<typeof useSitesCells>;
// J9's cells for the address's search and filters, read again on a reset, with "Show more"; and the groups for the filters and the editor.
