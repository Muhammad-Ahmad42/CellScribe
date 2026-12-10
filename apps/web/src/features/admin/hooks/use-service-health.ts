"use client";

import { useMemo } from "react";

import { useRead, useZoneClock } from "@/lib/reads";

import { serviceHealthSource } from "../store/service-health-store";
import { supportAccessSource } from "../store/support-grants-store";

export function useServiceHealth(workspaceId: string) {
  const source = useMemo(() => serviceHealthSource(workspaceId), [workspaceId]);
  return useRead(source);
}

export function useSupportAccessRead(workspaceId: string) {
  const source = useMemo(() => supportAccessSource(workspaceId), [workspaceId]);
  return useRead(source);
}

export const useHealthClock = useZoneClock;
// J21's two reads from the workspace's registry (J21 §6): the health and the support access, each retried alone, and the zone clock.
