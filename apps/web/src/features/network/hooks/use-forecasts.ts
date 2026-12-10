"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore, type ReadView, useRead } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type {
  ForecastFilters,
  ForecastGroupPage,
} from "../schemas/forecast-schema";
import {
  createForecastListStore,
  createForecastMoreStore,
  forecastGroupsSource,
  forecastListKey,
  showMoreForecasts,
} from "../store/forecasts-store";

export function useForecasts(workspaceId: string, filters: ForecastFilters) {
  const name = forecastListKey(workspaceId, filters.group ?? null);
  const more = useScopedStore(`${name}:more`, createForecastMoreStore);
  const list = useScopedStore(name, () =>
    createForecastListStore(workspaceId, filters),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  useLiveEvent(["job.progress", "reset"], () => {
    void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => void showMoreForecasts(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { resource, more: moreState, ...actions };
}

export type ForecastsView = ReturnType<typeof useForecasts>;

export function useForecastGroups(
  workspaceId: string,
): ReadView<ForecastGroupPage> {
  return useRead(forecastGroupsSource(workspaceId));
}
// D8's selector hooks: the forecast of one group, opened once and refreshed when a daily run moves on, with "Show more", and the groups.
