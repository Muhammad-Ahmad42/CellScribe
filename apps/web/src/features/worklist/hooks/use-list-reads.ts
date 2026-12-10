"use client";

import {
  createEpisodesStore,
  createRunIssuesStore,
  createRunNotesStore,
  createTopIssuesStore,
  type RunIssuesQuery,
} from "../store/list-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useTopIssues(workspaceId: string, allowed: boolean) {
  return useWorklistResource(
    `worklist.top-issues:${workspaceId}`,
    () => createTopIssuesStore(workspaceId),
    ["issue.created", "reset"],
    allowed,
  );
}

export function useRunIssues(
  workspaceId: string,
  query: RunIssuesQuery,
  enabled: boolean,
) {
  const { runId, severity, group, all } = query;
  return useWorklistResource(
    `worklist.run-issues:${runId}:${severity ?? "all"}:${group ?? "run"}:${all ? "all" : "top"}`,
    () => createRunIssuesStore(workspaceId, query),
    ["cause.labelled", "approval.requested", "approval.decided", "reset"],
    enabled,
  );
}

export function useRunDay(
  workspaceId: string,
  runId: string,
  allowed: boolean,
): string | null {
  const whole = { runId, severity: null, group: null, all: false };
  const { resource } = useRunIssues(workspaceId, whole, allowed);
  return resource.data?.day ?? null;
}

export function useRunNotes(
  workspaceId: string,
  runId: string,
  allowed: boolean,
) {
  return useWorklistResource(
    `worklist.run-notes:${runId}`,
    () => createRunNotesStore(workspaceId, runId),
    ["approval.requested", "approval.decided", "reset"],
    allowed,
  );
}

export function useEpisodes(
  workspaceId: string,
  runId: string,
  allowed: boolean,
) {
  return useWorklistResource(
    `worklist.episodes:${runId}`,
    () => createEpisodesStore(workspaceId, runId),
    ["reset"],
    allowed,
  );
}
// The selector hooks of the worklist's list cards: D1's top issues and E6's issues, notes and episodes, read only when allowed.
