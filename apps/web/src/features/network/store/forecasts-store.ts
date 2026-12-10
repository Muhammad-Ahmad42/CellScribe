import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  Forecast,
  ForecastFilters,
  ForecastGroupPage,
  ForecastPage,
} from "../schemas/forecast-schema";
import { forecastsService } from "../services";

export const FORECASTS_PAGE_SIZE = 50;

export type ForecastList = Omit<ForecastPage, "data"> & { rows: Forecast[] };

export interface ForecastMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  added: number;
}

export type ForecastListStore = ResourceStore<ForecastList>;
export type ForecastMoreStore = StoreApi<ForecastMoreState>;

export const forecastListKey = (workspaceId: string, group: string | null) =>
  `network.forecasts:${workspaceId}:${group ?? "all"}`;

export const createForecastMoreStore = (): ForecastMoreStore =>
  createStore<ForecastMoreState>()(() => ({
    status: "idle",
    error: null,
    added: 0,
  }));

const listOf = ({ data, ...page }: ForecastPage): ForecastList => ({
  ...page,
  rows: data,
});

export function createForecastListStore(
  workspaceId: string,
  filters: ForecastFilters,
): ForecastListStore {
  return createResourceStore<ForecastList>(
    async ({ signal }) => {
      const page = await forecastsService.listForecasts(
        workspaceId,
        { ...filters, limit: FORECASTS_PAGE_SIZE },
        { signal },
      );
      const mark = page.stale;
      const stale = mark
        ? { lastArrivedAt: mark.last_file_at, expectedBy: mark.usual_at }
        : null;
      return { data: listOf(page), stale };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: forecastsService.subscribe,
    },
  );
}

export async function showMoreForecasts(
  store: ForecastListStore,
  more: ForecastMoreStore,
  workspaceId: string,
  filters: ForecastFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.next_cursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await forecastsService.listForecasts(workspaceId, {
      ...filters,
      cursor,
      limit: FORECASTS_PAGE_SIZE,
    });
    const { resource } = store.getState();
    if (!resource.data) return;
    const rows = [...resource.data.rows, ...page.data];
    const data = { ...resource.data, rows, next_cursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle", added: page.data.length });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export function forecastGroupsSource(
  workspaceId: string,
): ReadSource<ForecastGroupPage> {
  return {
    key: `network.forecastGroups:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<ForecastGroupPage>(
        async ({ signal }) => ({
          data: await forecastsService.listGroups(workspaceId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: forecastsService.subscribe },
      ),
  };
}
// D8's stores (D8 §6): the forecast of one group, its next page joined at the foot, and the groups the select offers.
