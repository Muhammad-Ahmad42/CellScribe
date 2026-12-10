import type {
  CellEventPage,
  CellEventsQuery,
  CellIssuePage,
  CellKpiPage,
  CellPageQuery,
  CellSeries,
  CellSeriesQuery,
} from "../lib/cell-page-types";

export interface CellPageHistoryService {
  listKpis(workspaceId: string): Promise<CellKpiPage>;
  getSeries(workspaceId: string, query: CellSeriesQuery): Promise<CellSeries>;
  listIssues(
    workspaceId: string,
    cellId: number,
    query: CellPageQuery,
  ): Promise<CellIssuePage>;
  listEvents(
    workspaceId: string,
    cellId: number,
    query: CellEventsQuery,
  ): Promise<CellEventPage>;
  subscribe?(listener: () => void): () => void;
}
// D5's history reads (D5 §6): the KPI options, one KPI's series by day or by hour, the cell's past issues and its events, both paged.
