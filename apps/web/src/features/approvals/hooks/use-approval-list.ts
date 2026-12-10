"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { showMore } from "../store/approval-actions";
import {
  createApprovalListStore,
  createMoreStore,
  type ListKey,
  listStoreKey,
} from "../store/approvals-store";
import { APPROVAL_EVENTS } from "./use-approvals-summary";
import { useApprovalsWorkspace } from "./use-approvals-workspace";

export function useListStores(workspaceId: string | null, key: ListKey) {
  const id = workspaceId ?? "none";
  const name = listStoreKey(id, key);
  const more = useScopedStore(`${name}:more`, () => createMoreStore(key.limit));
  const list = useScopedStore(name, () =>
    createApprovalListStore(workspaceId ?? "", key, more),
  );
  return { list, more };
}

export function useApprovalList(key: ListKey, enabled = true) {
  const workspaceId = useApprovalsWorkspace();
  const { list, more } = useListStores(workspaceId, key);
  const active = enabled && workspaceId !== null;
  useEffect(() => {
    if (active) openStore(list);
  }, [active, list]);
  useLiveEvent(APPROVAL_EVENTS, () => {
    if (active) void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => void showMore(list, more, workspaceId ?? "", key),
    }),
    [list, more, workspaceId, key],
  );
  return { workspaceId, store: list, resource, more: moreState, ...actions };
}
// Reads one tab of approvals for the scope's workspace: its first pages, "Show more", and a refresh on each approval event.
