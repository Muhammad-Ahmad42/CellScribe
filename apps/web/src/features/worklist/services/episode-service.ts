import type {
  EpisodeCellPage,
  EpisodeDetail,
  EpisodeSeries,
  EpisodeSeriesQuery,
} from "../lib/episode-types";

export const EPISODE_CELLS_LIMIT = 50;

export interface EpisodeService {
  getEpisode(workspaceId: string, episodeId: string): Promise<EpisodeDetail>;
  getEpisodeSeries(
    workspaceId: string,
    query: EpisodeSeriesQuery,
  ): Promise<EpisodeSeries>;
  listEpisodeCells(
    workspaceId: string,
    episodeId: string,
    cursor: string | null,
  ): Promise<EpisodeCellPage>;
  subscribe?(listener: () => void): () => void;
}
// The episode service (D3 §6): one network-wide episode, its series for one KPI and its cells, 50 a page.
