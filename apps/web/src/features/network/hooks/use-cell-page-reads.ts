"use client";

import type { LiveEventType } from "@/lib/realtime";
import { useRead } from "@/lib/reads";

import type { CellSeriesQuery } from "../lib/cell-page-types";
import {
  createCellStore,
  createForecastStore,
  createKpisStore,
  createNeighboursStore,
  createSeriesStore,
} from "../store/cell-page-stores";

const LIVE: readonly LiveEventType[] = [
  "issue.created",
  "job.progress",
  "reset",
];

export function useCell(workspaceId: string, cellId: number) {
  return useRead({
    key: `network.cell:${cellId}`,
    events: LIVE,
    create: () => createCellStore(workspaceId, cellId),
  });
}

export function useCellKpis(workspaceId: string, enabled: boolean) {
  return useRead(
    {
      key: `network.cell-kpis:${workspaceId}`,
      events: ["reset"],
      create: () => createKpisStore(workspaceId),
    },
    enabled,
  );
}

export function useCellSeries(
  workspaceId: string,
  query: CellSeriesQuery,
  enabled: boolean,
) {
  const { cellId, kpi, from, to, grain } = query;
  return useRead(
    {
      key: `network.cell-series:${cellId}:${kpi}:${from}:${to}:${grain}`,
      events: LIVE,
      create: () => createSeriesStore(workspaceId, query),
    },
    enabled,
  );
}

export function useCellNeighbours(
  workspaceId: string,
  cellId: number,
  enabled: boolean,
) {
  return useRead(
    {
      key: `network.cell-neighbours:${cellId}`,
      events: LIVE,
      create: () => createNeighboursStore(workspaceId, cellId),
    },
    enabled,
  );
}

export function useCellForecast(
  workspaceId: string,
  cellId: number,
  enabled: boolean,
) {
  return useRead(
    {
      key: `network.cell-forecast:${cellId}`,
      events: LIVE,
      create: () => createForecastStore(workspaceId, cellId),
    },
    enabled,
  );
}
// D5's selector hooks over its stores: each read opened when its tab first shows, refreshed on a new issue, a finished run or a reset.
