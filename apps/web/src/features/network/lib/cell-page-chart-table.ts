import type { ChartTableData } from "@/components/data-viz/chart-table";

import {
  dayText,
  figureText,
  fill,
  hourLabel,
  rangeEdges,
} from "./cell-page-figures";
import type { CellSeries, CellSeriesPoint } from "./cell-page-types";
import type { CellPageWords } from "./cell-page-words";

export type ChartContext = {
  cell: string;
  kpi: { name: string; unit: string };
  words: CellPageWords;
};

export function cellText(point: CellSeriesPoint, ctx: ChartContext): string {
  if (point.value !== null) return figureText(point.value, ctx.kpi.unit);
  const reason = point.missing_reason?.text;
  return reason ? fill(ctx.words.noValue, { reason }) : ctx.words.dash;
}

const maybe = (value: number | null | undefined, ctx: ChartContext) =>
  value === null || value === undefined
    ? ctx.words.dash
    : figureText(value, ctx.kpi.unit);

function rangeText(point: CellSeriesPoint, ctx: ChartContext): string {
  if (point.low === null || point.high === null) return ctx.words.dash;
  const edges = rangeEdges(point.low, point.high, ctx.kpi.unit);
  return fill(ctx.words.kpi.range, edges);
}

function hourTable(series: CellSeries, ctx: ChartContext): ChartTableData {
  const { kpi } = ctx.words;
  const day = dayText(series.points[0]?.day ?? "");
  return {
    caption: fill(kpi.hoursCaption, { kpi: ctx.kpi.name, cell: ctx.cell, day }),
    columns: [kpi.hour, ctx.kpi.name, kpi.usual],
    rows: series.points.map((point) => ({
      label: hourLabel(point.hour),
      cells: [cellText(point, ctx), maybe(point.median, ctx)],
    })),
  };
}

function dayTable(series: CellSeries, ctx: ChartContext): ChartTableData {
  const { kpi } = ctx.words;
  const coverage = (point: CellSeriesPoint) =>
    point.coverage ? fill(kpi.coverage, { ...point.coverage }) : ctx.words.dash;
  return {
    caption: fill(kpi.caption, { kpi: ctx.kpi.name, cell: ctx.cell }),
    columns: [kpi.tableDay, ctx.kpi.name, kpi.tableNormal, kpi.tableCoverage],
    rows: series.points.map((point) => ({
      label: dayText(point.day),
      cells: [cellText(point, ctx), rangeText(point, ctx), coverage(point)],
    })),
  };
}

export function chartTable(series: CellSeries, ctx: ChartContext) {
  return series.grain === "hour"
    ? hourTable(series, ctx)
    : dayTable(series, ctx);
}
// D5's KPI table (D5 §8 "Table", §12): every day with its normal range and coverage, or every hour with its usual value.
