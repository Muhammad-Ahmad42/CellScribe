"use client";

import { useRun } from "./use-run";

export function useRunReportId(
  workspaceId: string,
  runId: string,
): string | null | undefined {
  const { resource } = useRun(workspaceId, runId);
  return resource.data ? resource.data.report_id : undefined;
}
// The report built from a run, for the route that places the reports feature's parts on E6: undefined while loading, null for none.
