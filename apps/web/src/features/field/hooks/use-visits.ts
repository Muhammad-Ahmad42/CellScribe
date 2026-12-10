"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { VisitsFilters } from "../schemas/visits-filters";
import { showMoreVisits } from "../store/visits-actions";
import {
  createVisitsListStore,
  createVisitsMoreStore,
  visitsListKey,
} from "../store/visits-store";

export function useVisits(workspaceId: string, filters: VisitsFilters) {
  const name = visitsListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, createVisitsMoreStore);
  const store = useScopedStore(name, () =>
    createVisitsListStore(workspaceId, filters),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  const actions = useMemo(
    () => ({
      store,
      retry: () => void store.getState().refresh(),
      showMore: () => void showMoreVisits(store, more, workspaceId, filters),
    }),
    [store, more, workspaceId, filters],
  );
  return { resource, more: useStore(more), ...actions };
}

export type VisitsRead = ReturnType<typeof useVisits>;
// K13's visits for one day and filters: opened once per visit to the page, with "Show more" and Retry.
