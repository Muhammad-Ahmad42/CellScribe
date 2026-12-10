"use client";

import { useState } from "react";

import type { EpisodeCellPage } from "../lib/episode-types";
import { createEpisodeCellsStore } from "../store/episode-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useEpisodeCells(workspaceId: string, episodeId: string) {
  const [before, setBefore] = useState<EpisodeCellPage | null>(null);
  const pages = before ? Math.ceil(before.data.length / 50) + 1 : 1;
  const { resource, retry } = useWorklistResource(
    `worklist.episode-cells:${episodeId}:${pages}`,
    () => createEpisodeCellsStore(workspaceId, episodeId, before),
    ["job.progress", "reset"],
  );
  const page = resource.data ?? before;
  const moreFailed = before !== null && resource.status === "error";
  return {
    page,
    error: before ? null : resource.error,
    failed: before === null && resource.status === "error",
    loadingMore: before !== null && resource.data === null && !moreFailed,
    moreError: moreFailed ? resource.error : null,
    added:
      before && resource.data
        ? resource.data.data.length - before.data.length
        : 0,
    retry,
    more() {
      if (resource.data?.next_cursor) setBefore(resource.data);
    },
  };
}

export type EpisodeCellsView = ReturnType<typeof useEpisodeCells>;
// D3's cells read (D3 §7): the first 50, then "Show more" adds the next page; a failed page keeps the rows and retries alone.
