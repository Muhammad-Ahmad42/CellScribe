import type { ChartTableData } from "@/components/data-viz/chart-table";
import type { TrendData } from "@/components/data-viz/trend-types";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type { DayScore } from "../schemas/operations-schema";
import { latestScore } from "./operations-figures";
import type { OperationsWords } from "./operations-words";

const TICKS = [0, 20, 40, 60, 80, 100].map((value) => ({
  value,
  label: String(value),
}));

export function scoreTrendData(days: readonly DayScore[]): TrendData {
  return {
    points: days.map((each) => ({
      label: formatShortDay(each.day),
      value: each.score,
    })),
    ticks: TICKS,
    domain: [0, 100],
  };
}

export function scoreTrendLabel(
  days: readonly DayScore[],
  words: OperationsWords,
) {
  const first = days[0]?.day;
  const last = days.at(-1)?.day;
  const latest = latestScore(days);
  if (!first || !last || !latest) return words.health.title;
  return fillTemplate(words.health.label, {
    from: formatShortDay(first),
    to: formatShortDay(last),
    latest: latest.score ?? "",
  });
}

export function captionOf(days: readonly DayScore[], words: OperationsWords) {
  const first = days[0]?.day;
  const last = days.at(-1)?.day;
  if (!first || !last) return words.health.title;
  return fillTemplate(words.health.caption, {
    from: formatShortDay(first),
    to: formatShortDay(last),
  });
}

export function scoreTrendTable(
  days: readonly DayScore[],
  words: OperationsWords,
): ChartTableData {
  return {
    caption: captionOf(days, words),
    columns: [words.health.day, words.health.score],
    rows: days.map((each) => ({
      label: formatShortDay(each.day),
      cells: [
        each.score === null
          ? `${words.dash} ${each.missing_reason?.text ?? words.health.gap}`
          : String(each.score),
      ],
    })),
  };
}
// H3's data-health chart (H3 §4, §12): one point a day from 0 to 100 with gaps for missing days, its sentence and its table.
