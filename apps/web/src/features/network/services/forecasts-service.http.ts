import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  forecastGroupPageSchema,
  forecastPageSchema,
} from "../schemas/forecast-schema";
import type { ForecastsService } from "./forecasts-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const forecastsService: ForecastsService = {
  async listForecasts(workspaceId, filters, options) {
    const { group, cursor, limit } = filters;
    const response = await http.get<unknown>(`${base(workspaceId)}/forecasts`, {
      params: { group, cursor, limit },
      signal: options?.signal,
    });
    const parsed = forecastPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("forecasts");
  },
  async listGroups(workspaceId, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/groups`, {
      signal: options?.signal,
    });
    const parsed = forecastGroupPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("groups");
  },
};
// The live forecasts service: GET …/forecasts?group=&cursor=&limit= and …/groups through lib/http, parsed with Zod.
