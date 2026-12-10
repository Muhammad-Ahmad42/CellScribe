import type {
  CellDetail,
  CellForecastPage,
  CellNeighbours,
} from "../lib/cell-page-types";
import {
  cellDetailSchema,
  cellNeighboursSchema,
} from "../schemas/cell-page-cell-schemas";
import { cellForecastPageSchema } from "../schemas/cell-page-forecast-schema";
import type { CellPageCellService } from "./cell-page-cell-service";
import { cellPath, readParsed, workspacePath } from "./cell-page-request.http";

export const cellPageCellService: CellPageCellService = {
  getCell: (workspaceId, cellId) =>
    readParsed<CellDetail>(
      cellPath(workspaceId, cellId),
      cellDetailSchema,
      "cell",
    ),
  listNeighbours: (workspaceId, cellId) =>
    readParsed<CellNeighbours>(
      cellPath(workspaceId, cellId, "/neighbours"),
      cellNeighboursSchema,
      "neighbours",
    ),
  getForecast: (workspaceId, cellId) =>
    readParsed<CellForecastPage>(
      workspacePath(workspaceId, "/forecasts"),
      cellForecastPageSchema,
      "forecast",
      { cell_id: cellId, limit: 1 },
    ),
};
// The live cell reads: GET /cells/{cellId}, its /neighbours and /forecasts?cell_id=, each parsed with Zod.
