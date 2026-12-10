import type { TrendChartProps } from "@/components/data-viz/trend-chart";

import { dayTime, figureText, fill } from "./verification-figures";
import { chartTicks } from "./verification-ticks";
import type { VerificationKpi, VerificationSeries } from "./verification-types";
import type { VerificationWords } from "./verification-words";

export type ChartContext = {
  kpi: VerificationKpi;
  series: VerificationSeries;
  cellCount: number;
  doneAt: string;
  zone: string;
  words: VerificationWords;
};

const hourLabel = (value: string, zone: string) => {
  const { day, time } = dayTime(value, zone);
  return `${day} · ${time}`;
};

function valueText(value: number | null, ctx: ChartContext) {
  return value === null ? ctx.words.dash : figureText(value, ctx.kpi.kpi.unit);
}

function chartTable(ctx: ChartContext): TrendChartProps["table"] {
  const { beforeAfter } = ctx.words;
  const name = ctx.kpi.kpi.name;
  return {
    caption: fill(beforeAfter.caption, { kpiName: name }),
    columns: [beforeAfter.hour, name, beforeAfter.window],
    rows: ctx.series.points.map((point) => ({
      label: hourLabel(point.period_start, ctx.zone),
      cells: [
        valueText(point.value, ctx),
        point.window === "before" ? beforeAfter.before : beforeAfter.after,
      ],
    })),
  };
}

function chartSentence(ctx: ChartContext): string {
  return fill(ctx.words.beforeAfter.sentence, {
    kpiName: ctx.kpi.kpi.name,
    count: ctx.cellCount,
    before: valueText(ctx.kpi.before ?? ctx.series.before_average, ctx),
    after: valueText(ctx.kpi.after, ctx),
    day: dayTime(ctx.doneAt, ctx.zone).day,
  });
}

function chartData(ctx: ChartContext): TrendChartProps["data"] {
  const { points, before_average: average } = ctx.series;
  const numbers = points.flatMap((point) =>
    point.value === null ? [] : [point.value],
  );
  const { values, domain } = chartTicks(
    average === null ? numbers : [...numbers, average],
  );
  const change = points.findIndex((point) => point.window === "after");
  return {
    points: points.map((point) => ({
      label: hourLabel(point.period_start, ctx.zone),
      value: point.value,
    })),
    ticks: values.map((value) => ({
      value,
      label: figureText(value, ctx.kpi.kpi.unit),
    })),
    domain,
    comparison: average === null ? undefined : points.map(() => average),
    markers:
      change < 0
        ? undefined
        : [
            {
              index: change,
              label: fill(
                ctx.words.beforeAfter.marker,
                dayTime(ctx.doneAt, ctx.zone),
              ),
            },
          ],
  };
}

export function verificationChart(ctx: ChartContext): TrendChartProps {
  return {
    label: chartSentence(ctx),
    data: chartData(ctx),
    legend: {
      line: ctx.kpi.kpi.name,
      comparison: ctx.words.beforeAfter.legendBefore,
    },
    table: chartTable(ctx),
  };
}

export { chartTable as verificationChartTable };
// D10's chart from a KPI's hourly series (D10 §4, §12): the line over both windows, the before average dashed, the change marked.
