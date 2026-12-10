import type { components } from "@cellscribe/contracts";

type Schemas = components["schemas"];

export type EpisodeDetail = Schemas["EpisodeDetail"];
export type EpisodeKpi = EpisodeDetail["kpis"][number];
export type EpisodeImpact = EpisodeDetail["impact"][number];
export type EpisodeSeries = Schemas["EpisodeSeries"];
export type EpisodePoint = EpisodeSeries["points"][number];
export type EpisodeCellPage = Schemas["EpisodeCellPage"];
export type EpisodeCell = Schemas["EpisodeCell"];
export type EpisodeSeriesQuery = { episodeId: string; kpi: string | null };
// D3's contract types (D3 §6): the episode, its series by KPI and its page of cells.
