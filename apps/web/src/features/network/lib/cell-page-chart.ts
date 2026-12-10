import type { TrendChartProps } from "@/components/data-viz/trend-chart";
import { displayName, formatShortDay } from "@/lib/format";

import {
  cellText,
  type ChartContext,
  chartTable,
} from "./cell-page-chart-table";
import {
  dayText,
  figureText,
  fill,
  hourLabel,
  rangeEdges,
} from "./cell-page-figures";
import { chartTicks } from "./cell-page-ticks";
import type { CellSeries, CellSeriesPoint } from "./cell-page-types";

export type { ChartContext } from "./cell-page-chart-table";

const byHour = (series: CellSeries) => series.grain === "hour";

export function bandOf(series: CellSeries) {
  const point = series.points.find((each) => each.low !== null);
  if (!point || point.low === null || point.high === null) return undefined;
  return { low: point.low, high: point.high };
}

function episodeOf(series: CellSeries, ctx: ChartContext) {
  const episode = series.episodes?.[0];
  if (!episode || byHour(series)) return undefined;
  const start = series.points.findIndex(
    (each) => each.day >= episode.started_on,
  );
  if (start < 0) return undefined;
  const { kpi } = ctx.words;
  const legend = episode.network_wide ? kpi.episodeWide : kpi.episode;
  const end = series.points.length - 1;
  return { start, end, label: displayName(episode.name), legend };
}

export function chartLegend(series: CellSeries, ctx: ChartContext) {
  const { kpi } = ctx.words;
  const days = series.baseline_window_days;
  const band =
    bandOf(series) && days ? fill(kpi.legendBand, { days }) : undefined;
  return {
    line: ctx.kpi.name,
    band,
    comparison: byHour(series) ? kpi.usual : undefined,
    episode: episodeOf(series, ctx)?.legend,
  };
}

function pointLabel(series: CellSeries, point?: CellSeriesPoint): string {
  if (!point) return "";
  return byHour(series) ? hourLabel(point.hour) : dayText(point.day);
}

function chartSentence(series: CellSeries, ctx: ChartContext): string {
  const last = series.points.at(-1);
  const band = bandOf(series);
  const values = {
    kpi: ctx.kpi.name,
    cell: ctx.cell,
    first: pointLabel(series, series.points[0]),
    last: pointLabel(series, last),
    value: last ? cellText(last, ctx) : ctx.words.dash,
  };
  if (!band) return fill(ctx.words.kpi.sentenceNoBand, values);
  const edges = rangeEdges(band.low, band.high, ctx.kpi.unit);
  return fill(ctx.words.kpi.sentence, { ...values, ...edges });
}

function chartData(series: CellSeries, ctx: ChartContext) {
  const numbers = series.points.flatMap((point) =>
    [point.value, point.low, point.high].filter((value) => value !== null),
  );
  const { values, domain } = chartTicks(numbers);
  const label = (point: CellSeriesPoint) =>
    byHour(series) ? hourLabel(point.hour) : formatShortDay(point.day);
  return {
    points: series.points.map((point) => ({
      label: label(point),
      value: point.value,
    })),
    ticks: values.map((value) => ({
      value,
      label: figureText(value, ctx.kpi.unit),
    })),
    domain,
    band: bandOf(series),
    comparison: byHour(series)
      ? series.points.map((point) => point.median ?? null)
      : undefined,
    episode: episodeOf(series, ctx),
  };
}

export function seriesChart(
  series: CellSeries,
  ctx: ChartContext,
): TrendChartProps {
  return {
    label: chartSentence(series, ctx),
    data: chartData(series, ctx),
    legend: chartLegend(series, ctx),
    table: chartTable(series, ctx),
  };
}
// D5's KPI chart from a series (D5 §4, §12): by day with the band and the episode, or by hour against each hour's usual value.
