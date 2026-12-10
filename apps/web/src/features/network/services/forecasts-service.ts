import type {
  ForecastFilters,
  ForecastGroupPage,
  ForecastPage,
} from "../schemas/forecast-schema";

export interface ForecastReadOptions {
  signal?: AbortSignal;
}

export interface ForecastsService {
  listForecasts(
    workspaceId: string,
    filters: ForecastFilters,
    options?: ForecastReadOptions,
  ): Promise<ForecastPage>;
  listGroups(
    workspaceId: string,
    options?: ForecastReadOptions,
  ): Promise<ForecastGroupPage>;
  subscribe?(listener: () => void): () => void;
}
// The forecasts service (D8 §6): one page of cells by weeks until congestion, and the groups the "Group" select offers.
