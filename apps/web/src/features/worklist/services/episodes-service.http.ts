import { http } from "@/lib/http";

import type { EpisodePage } from "../lib/worklist-types";
import { episodePageSchema } from "../schemas/episode-series-schemas";
import type { EpisodesService } from "./episodes-service";
import { parsed, queryOf, workspacePath } from "./http-parse";

export const episodesService: EpisodesService = {
  async listEpisodes(workspaceId, runId) {
    const params = queryOf({ run_id: runId, limit: 200 });
    const response = await http.get<unknown>(
      workspacePath(workspaceId, "/episodes"),
      { params },
    );
    return parsed<EpisodePage>(episodePageSchema, response.data, "episodes");
  },
};
// The live episodes service: GET /episodes?run_id= through lib/http, parsed with Zod.
