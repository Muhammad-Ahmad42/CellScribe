"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { useScopedStore } from "@/lib/store";

import type { RejectPage } from "../schemas/load-health-schema";
import { createRejectsStore, rejectsKey } from "../store/load-rejects-store";

export function useLoadRejects(
  workspaceId: string,
  loadId: string,
  first: RejectPage,
) {
  const store = useScopedStore(rejectsKey(workspaceId, loadId), () =>
    createRejectsStore(),
  );
  useEffect(() => {
    store.getState().seed(first);
  }, [store, first]);
  const state = useStore(store);
  const held = state.loadId === first.load_id;
  return {
    fileName: held ? state.fileName : first.file_name,
    total: held ? state.total : first.total,
    rows: held ? state.rows : first.data,
    hasMore: held ? state.next !== null : first.next_cursor !== null,
    status: state.status,
    error: state.error,
    showMore: () => void state.more(workspaceId),
  };
}
// E4's rejected rows of one file: the load's first page at once, then the next pages joined at the foot.
