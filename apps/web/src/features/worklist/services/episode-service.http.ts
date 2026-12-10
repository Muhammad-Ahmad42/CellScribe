import { http, pathSegment } from "@/lib/http";

import type {
  EpisodeCellPage,
  EpisodeDetail,
  EpisodeSeries,
} from "../lib/episode-types";
import {
  episodeCellPageSchema,
  episodeDetailSchema,
  episodeSeriesSchema,
} from "../schemas/episode-detail-schemas";
import { EPISODE_CELLS_LIMIT, type EpisodeService } from "./episode-service";
import { parsed, queryOf, workspacePath } from "./http-parse";

const episodePath = (workspaceId: string, episodeId: string, rest = "") =>
  workspacePath(workspaceId, `/episodes/${pathSegment(episodeId)}${rest}`);

export const episodeService: EpisodeService = {
  async getEpisode(workspaceId, episodeId) {
    const response = await http.get<unknown>(
      episodePath(workspaceId, episodeId),
    );
    return parsed<EpisodeDetail>(episodeDetailSchema, response.data, "episode");
  },
  async getEpisodeSeries(workspaceId, { episodeId, kpi }) {
    const response = await http.get<unknown>(
      episodePath(workspaceId, episodeId, "/series"),
      { params: queryOf({ kpi }) },
    );
    return parsed<EpisodeSeries>(
      episodeSeriesSchema,
      response.data,
      "episode series",
    );
  },
  async listEpisodeCells(workspaceId, episodeId, cursor) {
    const params = queryOf({ limit: EPISODE_CELLS_LIMIT, cursor });
    const response = await http.get<unknown>(
      episodePath(workspaceId, episodeId, "/cells"),
      { params },
    );
    return parsed<EpisodeCellPage>(
      episodeCellPageSchema,
      response.data,
      "episode cells",
    );
  },
};
// The live episode service (D3 §6): the episode, its series by KPI and its cells by cursor, through lib/http, parsed with Zod.
