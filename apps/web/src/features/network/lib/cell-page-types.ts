import type { components } from "@cellscribe/contracts";

type Schemas = components["schemas"];

export type CellDetail = Schemas["CellDetail"];
export type CellOpenIssue = Schemas["CellOpenIssue"];
export type CellState = Schemas["CellState"];
export type CellSeries = Schemas["CellSeries"];
export type CellSeriesPoint = CellSeries["points"][number];
export type CellIssuePage = Schemas["CellIssuePage"];
export type CellIssue = Schemas["CellIssue"];
export type CellIssueVerdict = Schemas["CellIssueVerdict"];
export type CellNeighbours = Schemas["CellNeighbours"];
export type CellNeighbour = Schemas["CellNeighbour"];
export type NeighbourFinding = Schemas["NeighbourFinding"];
export type CellEventPage = Schemas["CellEventPage"];
export type CellEvent = Schemas["CellEvent"];
export type CellForecastPage = Schemas["ForecastPage"];
export type CellForecast = Schemas["Forecast"];
export type CellKpiPage = Schemas["KpiPage"];
export type CellKpi = Schemas["KpiDefinition"];
export type MissingReason = Schemas["MissingReason"];
export type CellSeverity = Schemas["Severity"];

export const CELL_TABS = [
  "overview",
  "kpis",
  "issues",
  "neighbours",
  "changes",
  "capacity",
] as const;
export type CellTab = (typeof CELL_TABS)[number];

export const CELL_PERIODS = ["14", "28", "90"] as const;
export type CellPeriod = (typeof CELL_PERIODS)[number];

export const CELL_VIEWS = ["day", "hour", "table"] as const;
export type CellView = (typeof CELL_VIEWS)[number];

export type CellSeriesQuery = {
  cellId: number;
  kpi: string;
  from: string;
  to: string;
  grain: "day" | "hour";
};

export type CellPageQuery = { limit: number; cursor?: string | null };

export type CellEventsQuery = CellPageQuery & { from: string; to: string };

export type CellList<T> = { items: T[]; nextCursor: string | null };
// D5's contract types under short names, its tabs, periods and views, and the queries its services take.
