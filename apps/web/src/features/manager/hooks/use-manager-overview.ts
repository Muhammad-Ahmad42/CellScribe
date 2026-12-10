"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";

import { managerOverviewSource } from "../store/manager-overview-store";

export function useManagerOverview(workspaceId: string) {
  const source = useMemo(
    () => managerOverviewSource(workspaceId),
    [workspaceId],
  );
  return useRead(source);
}
// H1's overview read from the workspace's registry (H1 §6): the resource and its retry.
