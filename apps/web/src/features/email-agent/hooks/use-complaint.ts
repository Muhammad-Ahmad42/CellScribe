"use client";

import { useEffect } from "react";

import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  complaintStoreKey,
  createComplaintStore,
} from "../store/complaint-store";

const EVENTS = ["approval.requested", "approval.decided", "reset"] as const;

export function useComplaint(workspaceId: string, complaintId: string) {
  const store = useScopedStore(
    complaintStoreKey(workspaceId, complaintId),
    () => createComplaintStore(workspaceId, complaintId),
  );
  useEffect(() => {
    const state = store.getState();
    void (state.resource.status === "idle" ? state.load() : state.refresh());
  }, [store]);
  useLiveEvent(EVENTS, (event) => {
    const approvalId = store.getState().resource.data?.approval?.id;
    const ours =
      event.resource_id === complaintId || event.resource_id === approvalId;
    if (event.type === "reset" || ours) void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  return { store, resource, retry: () => void store.getState().refresh() };
}
// Reads one complaint for F8 from its store in the workspace's registry, read again on its own approval's events.
