"use client";

import { useEffect } from "react";

import type { AppError } from "@/lib/errors";
import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { ApprovalsSummary } from "../schemas/approval-schema";
import { createSummaryStore, summaryStoreKey } from "../store/approvals-store";
import { useApprovalsWorkspace } from "./use-approvals-workspace";

export const APPROVAL_EVENTS = [
  "approval.requested",
  "approval.decided",
  "reset",
] as const;

export interface SummaryView {
  data: ApprovalsSummary | null;
  error: AppError | null;
  retry: () => void;
}

export function useSummaryStore(workspaceId: string | null) {
  const id = workspaceId ?? "none";
  return useScopedStore(summaryStoreKey(id), () =>
    createSummaryStore(workspaceId ?? ""),
  );
}

export function useApprovalsSummary(enabled = true) {
  const workspaceId = useApprovalsWorkspace();
  const store = useSummaryStore(workspaceId);
  const active = enabled && workspaceId !== null;
  useEffect(() => {
    if (active) openStore(store);
  }, [active, store]);
  useLiveEvent(APPROVAL_EVENTS, () => {
    if (active) void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  return { resource, retry: () => void store.getState().refresh() };
}

export function useSummaryView(): SummaryView & { denied: AppError | null } {
  const { resource, retry } = useApprovalsSummary();
  const { status, data, error } = resource;
  return {
    data,
    error: status === "error" ? error : null,
    retry,
    denied: error?.kind === "permission" ? error : null,
  };
}
// Reads the approvals summary of the scope's workspace: the tab counts, the chips and D1's count, refreshed on approval events.
