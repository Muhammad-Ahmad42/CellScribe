"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import type { WorkloadSort } from "../schemas/team-workload-schema";
import {
  assigneesSource,
  teamWorkloadSource,
  workloadQueueSource,
} from "../store/team-workload-store";

export function useTeamWorkload(workspaceId: string, sort: WorkloadSort) {
  const source = useMemo(
    () => teamWorkloadSource(workspaceId, sort),
    [workspaceId, sort],
  );
  return useRead(source);
}

function useQueueSource(workspaceId: string, person: string | null) {
  return useMemo(
    () => workloadQueueSource(workspaceId, person ?? ""),
    [workspaceId, person],
  );
}

export function useWorkloadQueue(workspaceId: string, person: string | null) {
  return useRead(useQueueSource(workspaceId, person), person !== null);
}

export function useQueueStore(workspaceId: string, person: string | null) {
  const source = useQueueSource(workspaceId, person);
  return useScopedStore(source.key, source.create);
}

export function useAssignees(workspaceId: string, enabled: boolean) {
  const source = useMemo(() => assigneesSource(workspaceId), [workspaceId]);
  return useRead(source, enabled).resource.data?.data ?? [];
}
// H2's reads from the workspace's registry (H2 §6): the workload for a sort, a person's queue and its store, and the assignees.
