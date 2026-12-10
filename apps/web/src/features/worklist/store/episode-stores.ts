import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  EpisodeCellPage,
  EpisodeDetail,
  EpisodeSeries,
  EpisodeSeriesQuery,
} from "../lib/episode-types";
import { episodeService } from "../services";

const staleOf = (episode: EpisodeDetail) =>
  episode.stale
    ? { lastArrivedAt: episode.stale.last_file_at, expectedBy: null }
    : null;

export function createEpisodeStore(
  workspaceId: string,
  episodeId: string,
): ResourceStore<EpisodeDetail> {
  return createResourceStore(
    async () => {
      const episode = await episodeService.getEpisode(workspaceId, episodeId);
      return { data: episode, stale: staleOf(episode) };
    },
    { isEmpty: () => false, invalidatedBy: episodeService.subscribe },
  );
}

export function createEpisodeSeriesStore(
  workspaceId: string,
  query: EpisodeSeriesQuery,
): ResourceStore<EpisodeSeries> {
  return createResourceStore(
    async () => ({
      data: await episodeService.getEpisodeSeries(workspaceId, query),
    }),
    {
      isEmpty: (series) => series.points.length === 0,
      invalidatedBy: episodeService.subscribe,
    },
  );
}

export function createEpisodeCellsStore(
  workspaceId: string,
  episodeId: string,
  before: EpisodeCellPage | null,
): ResourceStore<EpisodeCellPage> {
  return createResourceStore(
    async () => {
      const cursor = before?.next_cursor ?? null;
      const page = await episodeService.listEpisodeCells(
        workspaceId,
        episodeId,
        cursor,
      );
      const data = before ? [...before.data, ...page.data] : page.data;
      return { data: { ...page, data } };
    },
    {
      isEmpty: (page) => page.data.length === 0,
      invalidatedBy: episodeService.subscribe,
    },
  );
}
// D3's stores (06 §6.4): the episode with its stale mark, its series by KPI, and its cells, each further page added to the ones before.
