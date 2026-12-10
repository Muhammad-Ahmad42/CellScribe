"use client";

import { useMemo } from "react";
import { useStore } from "zustand";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import {
  createEventsStore,
  createIssuesStore,
  createMoreStore,
  eventsRead,
  issuesRead,
  type ListStore,
  showMore,
} from "../store/cell-page-list-stores";

function useList<T>(
  key: string,
  create: () => ListStore<T>,
  read: Parameters<typeof showMore<T>>[2],
  enabled: boolean,
) {
  const more = useScopedStore(`${key}:more`, createMoreStore);
  const list = useScopedStore(key, create);
  const view = useRead(
    { key, events: ["issue.created", "reset"], create },
    enabled,
  );
  const moreState = useStore(more);
  const loadMore = useMemo(
    () => () => void showMore(list, more, read),
    [list, more, read],
  );
  return { ...view, more: moreState, showMore: loadMore };
}

export function useCellIssues(
  workspaceId: string,
  cellId: number,
  enabled: boolean,
) {
  const read = useMemo(
    () => issuesRead(workspaceId, cellId),
    [workspaceId, cellId],
  );
  return useList(
    `network.cell-issues:${cellId}`,
    () => createIssuesStore(workspaceId, cellId),
    read,
    enabled,
  );
}

export function useCellEvents(
  workspaceId: string,
  cellId: number,
  period: { from: string; to: string },
  enabled: boolean,
) {
  const { from, to } = period;
  const read = useMemo(
    () => eventsRead(workspaceId, cellId, from, to),
    [workspaceId, cellId, from, to],
  );
  return useList(
    `network.cell-events:${cellId}:${from}:${to}`,
    () => createEventsStore(workspaceId, cellId, { from, to }),
    read,
    enabled,
  );
}
// D5's paged reads: the issue history and the events, each with its "Show more" state, opened when their tab first shows.
