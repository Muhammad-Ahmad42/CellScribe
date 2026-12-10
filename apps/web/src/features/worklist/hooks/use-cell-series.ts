"use client";

import type { Issue } from "../lib/worklist-types";
import { createSeriesStore } from "../store/issue-stores";
import { useWorklistResource } from "./use-worklist-resource";

const DAY_MS = 86_400_000;

function daysBefore(day: string, count: number): string {
  const time = Date.parse(`${day}T00:00:00Z`) - count * DAY_MS;
  return new Date(time).toISOString().slice(0, 10);
}

export function useCellSeries(
  workspaceId: string,
  issue: Issue | null,
  grain: "day" | "hour",
) {
  const query = {
    cellId: issue?.cell.id ?? 0,
    kpi: issue?.kpi.code ?? "",
    from: issue
      ? grain === "day"
        ? daysBefore(issue.day, 13)
        : issue.day
      : "",
    to: issue?.day ?? "",
    grain,
  };
  return useWorklistResource(
    `worklist.series:${query.cellId}:${query.kpi}:${query.to}:${grain}`,
    () => createSeriesStore(workspaceId, query),
    ["reset"],
    issue !== null,
  );
}
// D4's trend read (D4 §6): 14 days to the issue's day, or that day by hour (V1), each period its own store.
