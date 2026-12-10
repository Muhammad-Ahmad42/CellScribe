import type { TrendData } from "@/components/data-viz/trend-chart";

import { dayText, figureText, fillWords } from "./format-figures";
import type { IssueOwnWords } from "./issue-words";
import { trendTicks } from "./trend-ticks";
import type { CellSeries, Issue } from "./worklist-types";

function ticksFor(values: number[], unit: string) {
  const { values: lines, domain } = trendTicks(values);
  const ticks = lines.map((value) => ({
    value,
    label: figureText(value, unit),
  }));
  return { ticks, domain };
}

const hourLabel = (hour: number | null) =>
  `${String(hour ?? 0).padStart(2, "0")}:00`;

export function trendData(
  series: CellSeries,
  issue: Issue,
  words: IssueOwnWords,
): TrendData {
  const byHour = series.grain === "hour";
  const points = series.points.map((point) => ({
    label: byHour ? hourLabel(point.hour) : dayText(point.day),
    value: point.value,
  }));
  const numbers = series.points.flatMap((point) =>
    [point.value, point.low, point.high].filter((value) => value !== null),
  );
  const { ticks, domain } = ticksFor(numbers, series.unit);
  const start = issue.episode
    ? series.points.findIndex(
        (point) => point.day >= (issue.episode?.started_on ?? ""),
      )
    : -1;
  return {
    points,
    ticks,
    domain,
    band: issue.band ?? undefined,
    episode:
      !byHour && issue.episode && start >= 0
        ? {
            start,
            end: points.length - 1,
            label: fillWords(words.episodeLabel, { name: issue.episode.name }),
          }
        : undefined,
  };
}
// D4's chart data (D4 §4.1): the series as points with its grid lines, the cell's normal band and the episode's span.
