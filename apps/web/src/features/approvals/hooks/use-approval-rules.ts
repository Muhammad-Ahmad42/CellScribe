"use client";

import { useEffect } from "react";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { createRulesStore, rulesStoreKey } from "../store/approvals-store";
import { useApprovalsWorkspace } from "./use-approvals-workspace";

export function useApprovalRules() {
  const workspaceId = useApprovalsWorkspace();
  const store = useScopedStore(rulesStoreKey(workspaceId ?? "none"), () =>
    createRulesStore(workspaceId ?? ""),
  );
  const active = workspaceId !== null;
  useEffect(() => {
    if (active) openStore(store);
  }, [active, store]);
  useLiveEvent(["reset"], () => {
    if (active) void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  return { resource, retry: () => void store.getState().refresh() };
}
// Reads who approves what and the agent's level for the scope's workspace, refreshed after a stream reset.
