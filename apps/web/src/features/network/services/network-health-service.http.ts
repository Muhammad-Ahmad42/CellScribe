import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  healthGroupPageSchema,
  heatmapPageSchema,
  type NetworkHealthFilters,
  sitePageSchema,
} from "../schemas/network-health-schema";
import type { NetworkHealthService } from "./network-health-service";

const TILE_STYLE = "/tiles/style.json";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

const joined = (values: readonly string[] | undefined) =>
  values?.length ? values.join(",") : undefined;

function paramsOf(filters: NetworkHealthFilters) {
  const { group, kpi, cursor, limit, days } = filters;
  return {
    group,
    kpi,
    cursor,
    limit,
    days,
    band: joined(filters.band),
    severity: joined(filters.severity),
    cause: joined(filters.cause),
  };
}

export const networkHealthService: NetworkHealthService = {
  async getHeatmap(workspaceId, filters, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/network-health/heatmap`,
      { params: paramsOf(filters), signal: options?.signal },
    );
    const parsed = heatmapPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("heatmap");
  },
  async listSites(workspaceId, filters, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/network-health/sites`,
      { params: paramsOf(filters), signal: options?.signal },
    );
    const parsed = sitePageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("sites");
  },
  async listGroups(workspaceId, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/groups`, {
      signal: options?.signal,
    });
    const parsed = healthGroupPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("groups");
  },
  getTiles: () => Promise.resolve({ style: TILE_STYLE, webgl: true }),
};
// The live network health service: the heatmap and sites reads with comma lists, the groups, and the tile style, parsed with Zod.
