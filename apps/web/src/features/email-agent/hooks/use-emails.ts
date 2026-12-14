"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { EmailFilters } from "../services/emails-service";
import {
  createEmailListStore,
  createMoreStore,
  emailListKey,
  showMoreEmails,
} from "../store/emails-store";

const EVENTS = [
  "approval.requested",
  "approval.decided",
  "reply.updated",
  "agent_run.updated",
  "quarantine.changed",
  "reset",
] as const;

export function useEmails(workspaceId: string, filters: EmailFilters) {
  const name = emailListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createEmailListStore(workspaceId, filters, more),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  useLiveEvent(EVENTS, () => {
    void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => void showMoreEmails(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { resource, more: moreState, ...actions };
}
// F2's list of emails for one set of filters: opened once, refreshed on each approval or reply event, with "Show more emails".
