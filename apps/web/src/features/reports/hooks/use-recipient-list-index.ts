"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { ListCreate } from "../schemas/recipient-list-admin-schema";
import {
  createList,
  createListIndexStore,
  listIndexKey,
  showMoreLists,
} from "../store/recipient-list-index-store";
import { createMoreStore } from "../store/reports-list-store";

export function useRecipientListIndex(workspaceId: string) {
  const name = listIndexKey(workspaceId);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const store = useScopedStore(name, () =>
    createListIndexStore(workspaceId, more),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  useLiveEvent(["approval.requested", "approval.decided", "reset"], () => {
    void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void store.getState().refresh(),
      refresh: () => store.getState().refresh(),
      showMore: () => void showMoreLists(store, more, workspaceId),
      create: (body: ListCreate) => createList(store, workspaceId, body),
    }),
    [store, more, workspaceId],
  );
  return { resource, more: moreState, ...actions };
}
// J11's lists: opened once, refreshed on approval events, with "Show more lists" and a new list's create.
