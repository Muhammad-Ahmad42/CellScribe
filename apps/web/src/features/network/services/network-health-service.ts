import type {
  HealthGroupPage,
  HeatmapPage,
  MapTiles,
  NetworkHealthFilters,
  SitePage,
} from "../schemas/network-health-schema";

export interface HealthReadOptions {
  signal?: AbortSignal;
}

export interface NetworkHealthService {
  getHeatmap(
    workspaceId: string,
    filters: NetworkHealthFilters,
    options?: HealthReadOptions,
  ): Promise<HeatmapPage>;
  listSites(
    workspaceId: string,
    filters: NetworkHealthFilters,
    options?: HealthReadOptions,
  ): Promise<SitePage>;
  listGroups(
    workspaceId: string,
    options?: HealthReadOptions,
  ): Promise<HealthGroupPage>;
  getTiles(workspaceId: string, options?: HealthReadOptions): Promise<MapTiles>;
  subscribe?(listener: () => void): () => void;
}
// The network health service (D6 §6): the heatmap and the sites reads, the groups the select offers and the map's tile style.
