"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { SentFilters } from "../services/replies-service";
import {
  createMoreStore,
  createSentListStore,
  sentListKey,
  showMoreSent,
} from "../store/sent-replies-store";

const EVENTS = ["reset"] as const;

function useRefreshOnFocus(refresh: () => void) {
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);
}

export function useSentReplies(workspaceId: string, filters: SentFilters) {
  const name = sentListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createSentListStore(workspaceId, filters, more),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  const refresh = useMemo(() => () => void list.getState().refresh(), [list]);
  useLiveEvent(EVENTS, refresh);
  useRefreshOnFocus(refresh);
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: refresh,
      showMore: () => void showMoreSent(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters, refresh],
  );
  return { resource, more: moreState, ...actions };
}
// F6's list of sent replies for one set of filters: opened once, refetched on focus and on reset (F6-Q3), with "Show more replies".
