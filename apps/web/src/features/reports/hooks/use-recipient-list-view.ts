"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type {
  ListChangeCreate,
  ListDecision,
} from "../schemas/recipient-list-admin-schema";
import {
  createListViewStore,
  decideChange,
  listViewKey,
  proposeChange,
  showMoreMembers,
  withdrawChange,
} from "../store/recipient-list-detail-store";
import { createMoreStore } from "../store/reports-list-store";

export function useRecipientListView(workspaceId: string, listId: string) {
  const name = listViewKey(workspaceId, listId);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const store = useScopedStore(name, () =>
    createListViewStore(workspaceId, listId),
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
      showMore: () => void showMoreMembers(store, more, workspaceId),
      propose: (body: ListChangeCreate) =>
        proposeChange(store, workspaceId, listId, body),
      decide: (approvalId: string, body: ListDecision) =>
        decideChange(store, workspaceId, approvalId, body),
      withdraw: (changeId: string) =>
        withdrawChange(store, workspaceId, changeId),
    }),
    [store, more, workspaceId, listId],
  );
  return { resource, more: moreState, ...actions };
}

export type ListViewControls = ReturnType<typeof useRecipientListView>;
// One list in J11's drawer: opened when shown, refreshed on approval events, with its members' next page and the change's writes.
