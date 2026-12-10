import type { CellSeries, SeriesQuery } from "../lib/worklist-types";

export interface CellSeriesService {
  getSeries(workspaceId: string, query: SeriesQuery): Promise<CellSeries>;
  subscribe?(listener: () => void): () => void;
}
// The cell series service (D4): one KPI's values for one cell over a period, by day or by hour.
