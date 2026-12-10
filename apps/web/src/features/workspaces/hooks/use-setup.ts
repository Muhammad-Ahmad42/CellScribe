"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";
import type { LiveEventType } from "@/lib/realtime";
import { useWorkspace } from "@/lib/session";
import { useScopedStore } from "@/lib/store";

import { createSetupStore, setupStoreKey } from "../store/setup-store";

const FALLBACK_ZONE = "UTC";
const EVENTS: readonly LiveEventType[] = ["job.progress", "load.failed"];

export function useSetup(workspaceId: string) {
  const source = useMemo(
    () => ({
      key: setupStoreKey(workspaceId),
      events: EVENTS,
      create: () => createSetupStore(workspaceId),
    }),
    [workspaceId],
  );
  return useRead(source);
}

export function useSetupStore(workspaceId: string) {
  return useScopedStore(setupStoreKey(workspaceId), () =>
    createSetupStore(workspaceId),
  );
}

export function useSetupWorkspace(workspaceId: string) {
  const workspace = useWorkspace(workspaceId);
  return {
    name: workspace?.name ?? "",
    zone: workspace?.time_zone ?? FALLBACK_ZONE,
  };
}
// Reads the setup for B5 and B7 (B5 §9): on each visit, keeping the old data, and on the events of a resource behind a step.
