"use client";

import { useEffect } from "react";

import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createRejectsStore,
  rejectsKey,
} from "../store/data-sources-rejects-store";

export function useSiteRejects(workspaceId: string, importId: string) {
  const store = useScopedStore(rejectsKey(workspaceId, importId), () =>
    createRejectsStore(workspaceId, importId),
  );
  useEffect(() => {
    if (store.getState().status === "idle") void store.getState().more();
  }, [store]);
  const view = useShallowStore(store, (state) => ({
    rows: state.rows,
    total: state.total,
    fileName: state.fileName,
    hasMore: state.next !== null,
    status: state.status,
    error: state.error,
  }));
  return { ...view, more: () => void store.getState().more() };
}
// J7's rejected rows of the last import (J7 §8): the first page as the frame opens, and "Show more rows" for the next by cursor.
