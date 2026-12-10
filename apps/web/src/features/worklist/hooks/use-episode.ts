"use client";

import { createEpisodeStore } from "../store/episode-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useEpisode(workspaceId: string, episodeId: string) {
  const { resource, retry } = useWorklistResource(
    `worklist.episode:${episodeId}`,
    () => createEpisodeStore(workspaceId, episodeId),
    ["job.progress", "reset"],
  );
  return { resource, retry };
}
// D3's episode read (D3 §6, §9): its own store, reloaded when a daily run moves on or the stream resets.
