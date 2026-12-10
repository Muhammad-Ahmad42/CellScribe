import type { ChartTableData } from "@/components/data-viz/chart-table";

import { dayText, figureText, fillWords } from "./format-figures";
import type { IssueOwnWords } from "./issue-words";
import type { CellSeries, Issue } from "./worklist-types";

const LONG = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const longDay = (day: string) => LONG.format(new Date(`${day}T00:00:00Z`));

type Point = CellSeries["points"][number];

const isOutside = (point: Point) =>
  point.low !== null &&
  point.high !== null &&
  point.value !== null &&
  (point.value < point.low || point.value > point.high);

function introOf(points: Point[], issue: Issue, words: IssueOwnWords): string {
  const first = points[0]?.day ?? "";
  const last = points.at(-1)?.day ?? "";
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return fillWords(words.chartIntro, {
    kpi: issue.kpi.name,
    cell: issue.cell.name,
    from: sameMonth ? String(Number(first.slice(8))) : longDay(first),
    to: longDay(last),
  });
}

function fellOf(outside: Point[], unit: string, words: IssueOwnWords): string {
  return outside
    .map((point, index) => {
      const last = index > 0 && index === outside.length - 1;
      return fillWords(last ? words.chartFellLast : words.chartFell, {
        value: point.value ?? "",
        unit,
        day: longDay(point.day),
      });
    })
    .join("");
}

export function trendSentence(
  series: CellSeries,
  issue: Issue,
  words: IssueOwnWords,
): string {
  const points = series.points.filter((point) => point.value !== null);
  if (!points.length) return "";
  const unit = series.unit === "%" ? words.percentWord : ` ${series.unit}`;
  const outside = points.filter(isOutside);
  const inside = fillWords(words.chartInside, {
    low: issue.band?.low ?? "",
    high: issue.band?.high ?? "",
    unit,
    count: points.length - outside.length,
  });
  return `${introOf(points, issue, words)}${inside}${fellOf(outside, unit, words)}${words.chartEnd}`;
}

export function trendTable(
  series: CellSeries,
  issue: Issue,
  words: IssueOwnWords,
): ChartTableData {
  const from = issue.episode?.started_on ?? "9999";
  return {
    caption: fillWords(words.chartCaption, {
      kpi: issue.kpi.name,
      cell: issue.cell.name,
    }),
    columns: [words.day, words.value, words.normalRange, words.inEpisode],
    rows: series.points.map((point) => ({
      label:
        series.grain === "hour" ? `${point.hour ?? 0}` : dayText(point.day),
      cells: [
        point.value === null ? "—" : figureText(point.value, series.unit),
        point.low === null || point.high === null
          ? "—"
          : fillWords(words.rangeCell, {
              low: point.low,
              high: figureText(point.high, series.unit),
            }),
        point.day >= from ? words.yes : words.no,
      ],
    })),
  };
}
// D4's chart in words (D4 §12): the sentence built from the data, and the hidden table of day, value, normal range and episode.
