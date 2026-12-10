import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  HealthGroupPage,
  HeatmapPage,
  HeatmapRowData,
  MapTiles,
  NetworkHealthFilters,
  NetworkSite,
  SitePage,
} from "../schemas/network-health-schema";
import { networkHealthService } from "../services";

export const HEALTH_PAGE_SIZE = 50;

export type HeatmapList = Omit<HeatmapPage, "data"> & {
  rows: HeatmapRowData[];
};
export type SitesList = Omit<SitePage, "data"> & { rows: NetworkSite[] };

type Paged = { rows: unknown[]; next_cursor: string | null };

export interface HealthMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  added: number;
}

export type HeatmapStore = ResourceStore<HeatmapList>;
export type SitesStore = ResourceStore<SitesList>;
export type HealthMoreStore = StoreApi<HealthMoreState>;

export const healthKey = (
  workspaceId: string,
  kind: "heatmap" | "sites",
  filters: NetworkHealthFilters,
) => `network.health.${kind}:${workspaceId}:${JSON.stringify(filters)}`;

export const createHealthMoreStore = (): HealthMoreStore =>
  createStore<HealthMoreState>()(() => ({
    status: "idle",
    error: null,
    added: 0,
  }));

const staleOf = (page: { stale: HeatmapPage["stale"] }) =>
  page.stale
    ? {
        lastArrivedAt: page.stale.last_file_at,
        expectedBy: page.stale.usual_at,
      }
    : null;

export function createHeatmapStore(
  workspaceId: string,
  filters: NetworkHealthFilters,
): HeatmapStore {
  return createResourceStore<HeatmapList>(
    async ({ signal }) => {
      const { data, ...page } = await networkHealthService.getHeatmap(
        workspaceId,
        { ...filters, limit: HEALTH_PAGE_SIZE },
        { signal },
      );
      return { data: { ...page, rows: data }, stale: staleOf(page) };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: networkHealthService.subscribe,
    },
  );
}

export function createSitesStore(
  workspaceId: string,
  filters: NetworkHealthFilters,
): SitesStore {
  return createResourceStore<SitesList>(
    async ({ signal }) => {
      const { data, ...page } = await networkHealthService.listSites(
        workspaceId,
        { ...filters, limit: HEALTH_PAGE_SIZE },
        { signal },
      );
      return { data: { ...page, rows: data }, stale: staleOf(page) };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: networkHealthService.subscribe,
    },
  );
}

export async function showMoreRows<T extends Paged>(
  store: ResourceStore<T>,
  more: HealthMoreStore,
  next: (
    cursor: string,
  ) => Promise<{ rows: T["rows"]; next_cursor: string | null }>,
) {
  const cursor = store.getState().resource.data?.next_cursor;
  if (!cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await next(cursor);
    const { resource } = store.getState();
    if (!resource.data) return;
    const rows = [...resource.data.rows, ...page.rows];
    const data = { ...resource.data, rows, next_cursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle", added: page.rows.length });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export function nextHeatmap(
  workspaceId: string,
  filters: NetworkHealthFilters,
) {
  return async (cursor: string) => {
    const page = await networkHealthService.getHeatmap(workspaceId, {
      ...filters,
      cursor,
      limit: HEALTH_PAGE_SIZE,
    });
    return { rows: page.data, next_cursor: page.next_cursor };
  };
}

export function nextSites(workspaceId: string, filters: NetworkHealthFilters) {
  return async (cursor: string) => {
    const page = await networkHealthService.listSites(workspaceId, {
      ...filters,
      cursor,
      limit: HEALTH_PAGE_SIZE,
    });
    return { rows: page.data, next_cursor: page.next_cursor };
  };
}

export function healthGroupsSource(
  workspaceId: string,
): ReadSource<HealthGroupPage> {
  return {
    key: `network.healthGroups:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<HealthGroupPage>(
        async ({ signal }) => ({
          data: await networkHealthService.listGroups(workspaceId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: networkHealthService.subscribe },
      ),
  };
}

export function healthTilesSource(workspaceId: string): ReadSource<MapTiles> {
  return {
    key: `network.healthTiles:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<MapTiles>(
        async ({ signal }) => ({
          data: await networkHealthService.getTiles(workspaceId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: networkHealthService.subscribe },
      ),
  };
}
// D6's stores (D6 §6): heatmap rows and sites with their next page joined at the foot, the groups for the select, the tile style.
