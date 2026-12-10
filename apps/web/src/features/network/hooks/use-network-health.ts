"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore, type ReadView, useRead } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type {
  HealthGroupPage,
  MapTiles,
  NetworkHealthFilters,
} from "../schemas/network-health-schema";
import {
  createHealthMoreStore,
  createHeatmapStore,
  createSitesStore,
  healthGroupsSource,
  healthKey,
  healthTilesSource,
  nextHeatmap,
  nextSites,
  showMoreRows,
} from "../store/network-health-store";

export function useHeatmap(
  workspaceId: string,
  filters: NetworkHealthFilters,
  enabled: boolean,
) {
  const name = healthKey(workspaceId, "heatmap", filters);
  const more = useScopedStore(`${name}:more`, createHealthMoreStore);
  const store = useScopedStore(name, () =>
    createHeatmapStore(workspaceId, filters),
  );
  useEffect(() => {
    if (enabled) openStore(store);
  }, [store, enabled]);
  useLiveEvent(["job.progress", "reset"], () => {
    if (enabled) void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void store.getState().refresh(),
      showMore: () =>
        void showMoreRows(store, more, nextHeatmap(workspaceId, filters)),
    }),
    [store, more, workspaceId, filters],
  );
  return { name, resource, more: moreState, ...actions };
}

export function useSites(
  workspaceId: string,
  filters: NetworkHealthFilters,
  enabled: boolean,
) {
  const name = healthKey(workspaceId, "sites", filters);
  const more = useScopedStore(`${name}:more`, createHealthMoreStore);
  const store = useScopedStore(name, () =>
    createSitesStore(workspaceId, filters),
  );
  useEffect(() => {
    if (enabled) openStore(store);
  }, [store, enabled]);
  useLiveEvent(["job.progress", "reset"], () => {
    if (enabled) void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void store.getState().refresh(),
      showMore: () =>
        void showMoreRows(store, more, nextSites(workspaceId, filters)),
    }),
    [store, more, workspaceId, filters],
  );
  return { name, resource, more: moreState, ...actions };
}

export type HeatmapView = ReturnType<typeof useHeatmap>;
export type SitesView = ReturnType<typeof useSites>;

export function useHealthGroups(
  workspaceId: string,
): ReadView<HealthGroupPage> {
  return useRead(healthGroupsSource(workspaceId));
}

export function useHealthTiles(
  workspaceId: string,
  enabled: boolean,
): ReadView<MapTiles> {
  return useRead(healthTilesSource(workspaceId), enabled);
}
// D6's selector hooks: the heatmap and the sites, opened only while their view shows, refreshed on a daily run; the groups and tiles.
