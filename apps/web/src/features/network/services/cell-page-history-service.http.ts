import type {
  CellEventPage,
  CellIssuePage,
  CellKpiPage,
  CellSeries,
} from "../lib/cell-page-types";
import {
  cellEventPageSchema,
  cellIssuePageSchema,
  cellSeriesSchema,
  kpiPageSchema,
} from "../schemas/cell-page-history-schemas";
import type { CellPageHistoryService } from "./cell-page-history-service";
import { cellPath, readParsed, workspacePath } from "./cell-page-request.http";

export const cellPageHistoryService: CellPageHistoryService = {
  listKpis: (workspaceId) =>
    readParsed<CellKpiPage>(
      workspacePath(workspaceId, "/kpis"),
      kpiPageSchema,
      "KPIs",
    ),
  getSeries: (workspaceId, { cellId, kpi, from, to, grain }) =>
    readParsed<CellSeries>(
      cellPath(workspaceId, cellId, "/series"),
      cellSeriesSchema,
      "cell series",
      { kpi, from, to, grain },
    ),
  listIssues: (workspaceId, cellId, { limit, cursor }) =>
    readParsed<CellIssuePage>(
      cellPath(workspaceId, cellId, "/issues"),
      cellIssuePageSchema,
      "cell issues",
      { limit, cursor },
    ),
  listEvents: (workspaceId, cellId, { from, to, limit, cursor }) =>
    readParsed<CellEventPage>(
      cellPath(workspaceId, cellId, "/events"),
      cellEventPageSchema,
      "cell events",
      { from, to, limit, cursor },
    ),
};
// The live history reads: GET /kpis and the cell's /series, /issues and /events, each parsed with Zod.
