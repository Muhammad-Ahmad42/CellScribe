"use client";

import { periodRange } from "../lib/cell-page-figures";
import { chosenKpi } from "../lib/cell-page-kpi-choice";
import type { CellDetail, CellPeriod } from "../lib/cell-page-types";
import { useCellKpis, useCellSeries } from "./use-cell-page-reads";

export function useCellKpiSeries(
  workspaceId: string,
  cell: CellDetail,
  wanted: { kpi: string | null; period: CellPeriod },
) {
  const kpis = useCellKpis(workspaceId, true);
  const list = kpis.resource.data?.data ?? [];
  const kpi = chosenKpi(wanted.kpi, cell, list);
  const range = periodRange(cell.as_of_day ?? cell.last_seen, wanted.period);
  const series = useCellSeries(
    workspaceId,
    { cellId: cell.id, kpi: kpi?.code ?? "", ...range, grain: "day" },
    kpi !== null,
  );
  const failed =
    kpis.resource.status === "error"
      ? kpis
      : series.resource.status === "error"
        ? series
        : null;
  return { list, kpi, range, series, failed };
}
// The KPI and its daily series that D5's KPI and What changed cards share: the catalogue, the chosen KPI, the period and any failure.
