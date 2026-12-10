"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { ChangesFilters } from "../schemas/changes-schema";
import {
  changeListKey,
  createChangeListStore,
  createChangesMoreStore,
  showMoreChanges,
} from "../store/changes-list-store";

export function useChanges(workspaceId: string, filters: ChangesFilters) {
  const name = changeListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, createChangesMoreStore);
  const list = useScopedStore(name, () =>
    createChangeListStore(workspaceId, filters),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  useLiveEvent(["job.progress", "reset"], () => {
    void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      refresh: () => list.getState().refresh(),
      showMore: () => void showMoreChanges(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { resource, more: moreState, ...actions };
}

export type ChangesView = ReturnType<typeof useChanges>;
// D9's selector hook: the changes of one verdict, opened once and refreshed when a comparison moves on, with "Show more".
