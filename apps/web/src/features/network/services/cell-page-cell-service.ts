import type {
  CellDetail,
  CellForecastPage,
  CellNeighbours,
} from "../lib/cell-page-types";

export interface CellPageCellService {
  getCell(workspaceId: string, cellId: number): Promise<CellDetail>;
  listNeighbours(workspaceId: string, cellId: number): Promise<CellNeighbours>;
  getForecast(workspaceId: string, cellId: number): Promise<CellForecastPage>;
  subscribe?(listener: () => void): () => void;
}
// D5's cell reads (D5 §6): the cell, its neighbours with the day's findings, and its capacity row from D8's forecasts filtered to it.
