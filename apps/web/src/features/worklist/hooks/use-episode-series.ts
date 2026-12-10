"use client";

import { createEpisodeSeriesStore } from "../store/episode-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useEpisodeSeries(
  workspaceId: string,
  episodeId: string,
  kpi: string | null,
) {
  const query = { episodeId, kpi };
  const { resource, retry } = useWorklistResource(
    `worklist.episode-series:${episodeId}:${kpi ?? "first"}`,
    () => createEpisodeSeriesStore(workspaceId, query),
    ["job.progress", "reset"],
  );
  return { resource, retry };
}
// D3's chart read (D3 §6): the series for the chosen KPI, the first when none is in the address, one store per KPI.
