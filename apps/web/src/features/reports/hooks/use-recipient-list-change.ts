"use client";

import { useEffect } from "react";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createListChangeStore,
  listChangeKey,
} from "../store/recipient-list-change-store";

export function useRecipientListChange(workspaceId: string, changeId: string) {
  const store = useScopedStore(listChangeKey(workspaceId, changeId), () =>
    createListChangeStore(workspaceId, changeId),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return { resource, retry: () => void store.getState().refresh() };
}
// The change ?change= names: read once when the drawer opens on it, in any state.
