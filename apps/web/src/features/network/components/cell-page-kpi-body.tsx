"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartialData } from "@/components/feedback/partial-data";
import { ChartTable } from "@/components/data-viz/chart-table";
import { useCan } from "@/lib/session";

import { seriesChart } from "../lib/cell-page-chart";
import { chartTable } from "../lib/cell-page-chart-table";
import { fill } from "../lib/cell-page-figures";
import type { CellDetail, CellSeries, CellView } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageChart } from "./cell-page-chart-chunk";
import { CellPageHeadline } from "./cell-page-headline";
import { CellPageHours } from "./cell-page-hours";
import { CellPageNoNormal } from "./cell-page-no-normal";

type CellPageKpiBodyProps = {
  workspaceId: string;
  cell: CellDetail;
  series: CellSeries;
  kpi: { code: string; name: string; unit: string };
  view: CellView;
  day: string | null;
  words: CellPageWords;
  access: PartErrorWords;
  onDay: (day: string | null) => void;
};

export function CellPageKpiBody(props: CellPageKpiBodyProps) {
  const { workspaceId, cell, series, kpi, view, words, access } = props;
  const canSeeLoads = useCan("loads.read", { workspaceId });
  const ctx = { cell: cell.name, kpi, words };
  const latest = cell.as_of_day ?? cell.last_seen;
  const loaded = series.days_loaded;
  const days = series.points.length;
  const hours = cell.granularity === "hourly" && (
    <CellPageHours
      {...{ workspaceId, kpi, words, access, latest }}
      cell={{ id: cell.id, name: cell.name }}
      day={props.day ?? latest}
      asTable={view === "table"}
      onDay={props.onDay}
    />
  );
  return (
    <>
      <CellPageHeadline series={series} words={words} />
      {series.baseline_gap ? (
        <CellPageNoNormal
          {...{ workspaceId, canSeeLoads }}
          cell={cell.name}
          gap={series.baseline_gap}
          words={words.kpi}
        />
      ) : null}
      {loaded != null && loaded < days ? (
        <PartialData
          label={words.kpi.dataHealth}
          status={fill(words.kpi.partialLead, { kpi: kpi.name })}
          limits={fill(words.kpi.partialLine, { have: loaded, days })}
        />
      ) : null}
      {view === "day" ? (
        <CellPageChart
          title={words.kpi.error}
          access={access}
          chart={seriesChart(series, ctx)}
        />
      ) : null}
      {view === "table" ? (
        <ChartTable visible table={chartTable(series, ctx)} />
      ) : null}
      {view === "day" ? null : hours}
    </>
  );
}
// D5's KPI card body (D5 §4, §8): headline, no normal yet, the partial strip, then the chart, the hours, or the tables.
