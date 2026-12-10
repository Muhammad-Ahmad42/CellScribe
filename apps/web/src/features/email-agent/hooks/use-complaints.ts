"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  complaintListKey,
  createComplaintListStore,
  createMoreStore,
  showMoreComplaints,
} from "../store/complaints-store";

const EVENTS = ["approval.requested", "approval.decided", "reset"] as const;

export function useComplaints(workspaceId: string) {
  const name = complaintListKey(workspaceId);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createComplaintListStore(workspaceId, more),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  const refresh = useMemo(() => () => void list.getState().refresh(), [list]);
  useLiveEvent(EVENTS, refresh);
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const showMore = useMemo(
    () => () => void showMoreComplaints(list, more, workspaceId),
    [list, more, workspaceId],
  );
  return { resource, more: moreState, retry: refresh, showMore };
}
// F8's list of complaints: opened once, read again on an approval event, with "Show more complaints".
