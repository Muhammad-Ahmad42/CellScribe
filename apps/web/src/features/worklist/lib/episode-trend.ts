import type { ChartTableData } from "@/components/data-viz/chart-table";
import type { TrendData } from "@/components/data-viz/trend-chart";

import type { EpisodeDetail, EpisodeSeries } from "./episode-types";
import type { EpisodeOwnWords } from "./episode-words";
import { dayText, figureText, fillWords } from "./format-figures";
import { trendTicks } from "./trend-ticks";

const DASH = "—";

function spanOf(series: EpisodeSeries, episode: EpisodeDetail) {
  const days = series.points.map((point) => point.day);
  const start = days.findIndex((day) => day >= episode.started_on);
  const last = episode.ended_on ?? days.at(-1) ?? "";
  const end = days.findLastIndex((day) => day <= last);
  return start >= 0 && end >= start ? { start, end } : null;
}

export function episodeTrendData(
  series: EpisodeSeries,
  episode: EpisodeDetail,
  own: EpisodeOwnWords,
): TrendData {
  const { unit } = series.kpi;
  const numbers = series.points.flatMap((point) =>
    [point.value, point.low, point.high].filter((value) => value !== null),
  );
  const { values, domain } = trendTicks(numbers);
  const span = spanOf(series, episode);
  return {
    points: series.points.map((point) => ({
      label: dayText(point.day),
      value: point.value,
    })),
    ticks: values.map((value) => ({ value, label: figureText(value, unit) })),
    domain,
    band: series.normal
      ? { low: series.normal.low, high: series.normal.high }
      : undefined,
    episode: span ? { ...span, label: own.legendEpisode } : undefined,
  };
}

export function episodeTrendSentence(
  series: EpisodeSeries,
  own: EpisodeOwnWords,
): string {
  const { kpi, normal, points } = series;
  const latest = points.findLast((point) => point.value !== null);
  const values = {
    kpi: kpi.name,
    cells: series.cell_count,
    first: dayText(points[0]?.day ?? ""),
    last: dayText(points.at(-1)?.day ?? ""),
  };
  if (!normal || !latest || latest.value === null) {
    return fillWords(own.chartShort, values);
  }
  return fillWords(own.chartSentence, {
    ...values,
    low: figureText(normal.low, kpi.unit),
    high: figureText(normal.high, kpi.unit),
    value: figureText(latest.value, kpi.unit),
    last: dayText(latest.day),
  });
}

export function episodeTrendTable(
  series: EpisodeSeries,
  own: EpisodeOwnWords,
  noValue: string,
): ChartTableData {
  const { unit, name } = series.kpi;
  return {
    caption: fillWords(own.chartCaption, { kpi: name }),
    columns: [own.day, name, own.normalColumn, own.coverage],
    rows: series.points.map((point) => ({
      label: dayText(point.day),
      cells: [
        point.value === null
          ? `${DASH} ${fillWords(noValue, { reason: point.missing_reason?.text ?? "" })}`
          : figureText(point.value, unit),
        point.low === null || point.high === null
          ? DASH
          : fillWords(own.rangeCell, {
              low: figureText(point.low, unit),
              high: figureText(point.high, unit),
            }),
        point.coverage ? fillWords(own.coverageCell, point.coverage) : DASH,
      ],
    })),
  };
}
// D3's chart (D3 §4, §12): the series as points with grid lines, the normal band and the episode's span, its sentence and its table.
