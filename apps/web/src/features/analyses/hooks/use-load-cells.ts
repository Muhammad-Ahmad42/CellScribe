"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  cellListKey,
  createCellListStore,
  showMoreCells,
} from "../store/load-cells-store";
import { createMoreStore } from "../store/runs-store";

export function useLoadCells(
  workspaceId: string,
  loadId: string,
  find: string,
) {
  const name = cellListKey(workspaceId, loadId, find);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createCellListStore(workspaceId, loadId, find),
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
      showMore: () =>
        void showMoreCells(list, more, { workspaceId, loadId, find }),
    }),
    [list, more, workspaceId, loadId, find],
  );
  return { resource, more: moreState, ...actions };
}
// E4's cells with findings for one search: opened once, refreshed on a reset, with "Show more cells".
