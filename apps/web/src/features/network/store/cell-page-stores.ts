import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  CellDetail,
  CellForecastPage,
  CellKpiPage,
  CellNeighbours,
  CellSeries,
  CellSeriesQuery,
} from "../lib/cell-page-types";
import { cellPageCellService, cellPageHistoryService } from "../services";

const cells = cellPageCellService;
const history = cellPageHistoryService;

const staleOf = (cell: CellDetail) =>
  cell.stale
    ? {
        lastArrivedAt: cell.stale.last_file_at,
        expectedBy: cell.stale.usual_at,
      }
    : null;

export function createCellStore(
  workspaceId: string,
  cellId: number,
): ResourceStore<CellDetail> {
  return createResourceStore(
    async () => {
      const cell = await cells.getCell(workspaceId, cellId);
      return {
        data: cell,
        stale: staleOf(cell),
        version: String(cell.version),
      };
    },
    { isEmpty: () => false, invalidatedBy: cells.subscribe },
  );
}

export function createNeighboursStore(
  workspaceId: string,
  cellId: number,
): ResourceStore<CellNeighbours> {
  return createResourceStore(
    async () => ({ data: await cells.listNeighbours(workspaceId, cellId) }),
    {
      isEmpty: (list) => list.data.length === 0,
      invalidatedBy: cells.subscribe,
    },
  );
}

export function createForecastStore(
  workspaceId: string,
  cellId: number,
): ResourceStore<CellForecastPage> {
  return createResourceStore(
    async () => ({ data: await cells.getForecast(workspaceId, cellId) }),
    { isEmpty: () => false, invalidatedBy: cells.subscribe },
  );
}

export function createKpisStore(
  workspaceId: string,
): ResourceStore<CellKpiPage> {
  return createResourceStore(
    async () => ({ data: await history.listKpis(workspaceId) }),
    { isEmpty: () => false, invalidatedBy: history.subscribe },
  );
}

export function createSeriesStore(
  workspaceId: string,
  query: CellSeriesQuery,
): ResourceStore<CellSeries> {
  return createResourceStore(
    async () => ({ data: await history.getSeries(workspaceId, query) }),
    { isEmpty: () => false, invalidatedBy: history.subscribe },
  );
}
// D5's stores (06 §6.3), each keyed by the cell and loaded when its tab first opens: the cell, neighbours, forecast, KPIs and series.
