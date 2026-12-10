"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { AuditFilters } from "../schemas/audit-schema";
import {
  auditListKey,
  createAuditListStore,
  createAuditMoreStore,
  showMoreAudit,
} from "../store/audit-store";

export function useAuditEvents(workspaceId: string, filters: AuditFilters) {
  const name = auditListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, createAuditMoreStore);
  const list = useScopedStore(name, () =>
    createAuditListStore(workspaceId, filters),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  useLiveEvent(["reset"], () => {
    void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => void showMoreAudit(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { key: name, resource, more: moreState, ...actions };
}

export type AuditEventsView = ReturnType<typeof useAuditEvents>;
// J14's events for the filters in the address: read once, read again on Refresh or a reset, with "Show more events" (no live list, J14 §6).
