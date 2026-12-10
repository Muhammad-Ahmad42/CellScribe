"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { RunFilters } from "../services/runs-service";
import {
  createMoreStore,
  createRunListStore,
  runListKey,
  showMoreRuns,
} from "../store/runs-store";

export function useRuns(workspaceId: string, filters: RunFilters) {
  const name = runListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createRunListStore(workspaceId, filters, more),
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
      showMore: () => void showMoreRuns(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { resource, more: moreState, ...actions };
}
// E1's list of runs for one set of filters: opened once, refreshed on each run event, with "Show more runs".
