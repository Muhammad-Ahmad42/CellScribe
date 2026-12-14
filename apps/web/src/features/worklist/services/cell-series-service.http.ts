import { http, pathSegment } from "@/lib/http";

import type { CellSeries } from "../lib/worklist-types";
import { cellSeriesSchema } from "../schemas/episode-series-schemas";
import type { CellSeriesService } from "./cell-series-service";
import { parsed, queryOf, workspacePath } from "./http-parse";

export const cellSeriesService: CellSeriesService = {
  async getSeries(workspaceId, query) {
    const path = workspacePath(
      workspaceId,
      `/cells/${pathSegment(String(query.cellId))}/series`,
    );
    const params = queryOf({
      kpi: query.kpi,
      from: query.from,
      to: query.to,
      grain: query.grain,
    });
    const response = await http.get<unknown>(path, { params });
    return parsed<CellSeries>(cellSeriesSchema, response.data, "cell series");
  },
};
// The live cell series service: GET /cells/{cellId}/series through lib/http, parsed with Zod.
