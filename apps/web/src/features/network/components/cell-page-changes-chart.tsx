"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import { useCellKpiSeries } from "../hooks/use-cell-kpi-series";
import { seriesChart } from "../lib/cell-page-chart";
import { eventMarkersOf, markedCount } from "../lib/cell-page-events";
import { fill } from "../lib/cell-page-figures";
import type { CellDetail, CellEvent, CellPeriod } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageChart } from "./cell-page-chart-chunk";
import { CellPageChartSkeleton } from "./cell-page-chart-skeleton";

type CellPageChangesChartProps = {
  workspaceId: string;
  cell: CellDetail;
  wanted: { kpi: string | null; period: CellPeriod };
  events: CellEvent[];
  zone: string;
  words: CellPageWords;
  access: PartErrorWords;
};

export function CellPageChangesChart(props: CellPageChangesChartProps) {
  const { workspaceId, cell, wanted, events, zone, words, access } = props;
  const read = useCellKpiSeries(workspaceId, cell, wanted);
  const { kpi, failed } = read;
  const series = read.series.resource.data;
  if (failed) {
    return (
      <PartError
        title={words.kpi.error}
        error={failed.resource.error}
        access={access}
        onRetry={failed.retry}
      />
    );
  }
  if (!kpi || !series) return <CellPageChartSkeleton />;
  const chart = seriesChart(series, { cell: cell.name, kpi, words });
  const count = markedCount(series, events, zone);
  const marked = fill(words.changes.marked, { count });
  return (
    <CellPageChart
      title={words.kpi.error}
      access={access}
      chart={{
        ...chart,
        label: `${chart.label} ${marked}`,
        data: { ...chart.data, markers: eventMarkersOf(series, events, zone) },
      }}
    />
  );
}
// D5's What changed chart (D5 §4): the KPI over the period with a marker on each day that holds a change, alarm or KPI drop.
