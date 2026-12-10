import { onMockControlsChanged } from "@/lib/mock";
import { getMockControls } from "@/lib/mock/controls";

import type { CellDetail, CellForecastPage } from "../lib/cell-page-types";
import {
  ASSIGNED_CELLS,
  cellById,
  cellStale,
} from "../mocks/cell-page-cells.fixtures";
import { forecastsNr04122 } from "../mocks/cell-page-forecast.fixtures";
import {
  neighboursNone,
  neighboursNr04122,
} from "../mocks/cell-page-neighbours.fixtures";
import {
  cellFail,
  cellFailIf,
  cellPageProblems,
  cellPageVariantNow,
  cellRead,
  mockCan,
} from "../mocks/cell-page-mock-read";
import { shortForecast } from "../mocks/cell-page-forecast-forms";
import type { CellPageCellService } from "./cell-page-cell-service";

const FIELD = "field_engineer";

function shaped(cell: CellDetail): CellDetail {
  const daily = cellPageVariantNow() === "cellDailyOnly";
  return {
    ...cell,
    granularity: daily ? "daily" : cell.granularity,
    open_issues: mockCan("issues.read") ? cell.open_issues : null,
  };
}

function cellOf(cellId: number): CellDetail {
  const variant = cellPageVariantNow();
  if (variant === "cellNotFound") cellFail(cellPageProblems.notFound);
  const field = getMockControls().rolePreset === FIELD;
  const assigned = ASSIGNED_CELLS.includes(cellId);
  if (variant === "cellNotAssigned" || (field && !assigned)) {
    cellFail(cellPageProblems.notAssigned);
  }
  return cellById(cellId) ?? cellFail(cellPageProblems.notFound);
}

function forecastOf(cellId: number): CellForecastPage {
  cellFailIf("cellForecastFails");
  const variant = cellPageVariantNow();
  if (cellId !== forecastsNr04122.data[0]?.cell.id) {
    return { ...forecastsNr04122, data: [], total: 0 };
  }
  if (variant === "cellForecastShort") return shortForecast(forecastsNr04122);
  if (variant !== "cellDailyOnly") return structuredClone(forecastsNr04122);
  const data = forecastsNr04122.data.map((row) => ({
    ...row,
    next_hour: null,
  }));
  return { ...forecastsNr04122, granularity: "daily", data };
}

export const cellPageCellService: CellPageCellService = {
  getCell: (workspaceId, cellId) =>
    cellRead(workspaceId, () => structuredClone(shaped(cellOf(cellId))), {
      stale: shaped(cellStale),
    }),
  listNeighbours: (workspaceId, cellId) =>
    cellRead(
      workspaceId,
      () => {
        cellFailIf("cellNeighboursFails");
        return cellId === neighboursNr04122.cell_id
          ? structuredClone(neighboursNr04122)
          : { ...neighboursNone, cell_id: cellId };
      },
      { empty: neighboursNone },
    ),
  getForecast: (workspaceId, cellId) =>
    cellRead(workspaceId, () => forecastOf(cellId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock cell reads: 404 and 403 as the variants and a field engineer's cells ask, the stale and daily forms, neighbours and forecast.
