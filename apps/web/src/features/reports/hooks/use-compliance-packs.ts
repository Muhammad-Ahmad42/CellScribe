"use client";

import { useEffect, useMemo } from "react";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createPackListStore,
  packListKey,
  showMorePacks,
} from "../store/compliance-packs-store";

const EVENTS = [
  "approval.requested",
  "approval.decided",
  "report.ready",
  "report.sent",
  "reset",
] as const;

export function useCompliancePacks(workspaceId: string) {
  const store = useScopedStore(packListKey(workspaceId), () =>
    createPackListStore(workspaceId),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  const refresh = useMemo(() => () => void store.getState().refresh(), [store]);
  useLiveEvent(EVENTS, refresh);
  const resource = useShallowStore(store, (state) => state.resource);
  const showMore = () => void showMorePacks(store, workspaceId);
  return { resource, retry: refresh, showMore };
}
// G3's list of packs: opened once, read again on an approval or report event, with "Show more packs".
