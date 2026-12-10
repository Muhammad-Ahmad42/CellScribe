import type { ChartTableData } from "@/components/data-viz/chart-table";
import type { TrendData } from "@/components/data-viz/trend-types";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type { DataHealthTrend } from "../schemas/service-health-schema";
import { plural } from "./service-health-text";
import type { ServiceHealthWords } from "./service-health-words";

type TrendWords = ServiceHealthWords["trend"];

const scored = (trend: DataHealthTrend) =>
  trend.days.flatMap((each) =>
    each.score === null ? [] : [{ day: each.day, score: each.score }],
  );

export function healthTrendData(trend: DataHealthTrend): TrendData {
  const values = scored(trend).map((each) => each.score);
  const lowest = Math.min(trend.threshold, ...values);
  const floor = Math.max(0, Math.floor((lowest - 5) / 10) * 10);
  const step = 100 - floor > 40 ? 20 : 10;
  const ticks = [];
  for (let value = floor; value <= 100; value += step) {
    ticks.push({ value, label: String(value) });
  }
  return {
    points: trend.days.map((each) => ({
      label: formatShortDay(each.day),
      value: each.score,
    })),
    ticks,
    domain: [floor, 100],
  };
}

export function healthTrendLabel(trend: DataHealthTrend, words: TrendWords) {
  const days = scored(trend);
  const first = trend.days[0]?.day;
  const last = trend.days.at(-1)?.day;
  const low = days.reduce<(typeof days)[number] | null>(
    (held, each) => (held && held.score <= each.score ? held : each),
    null,
  );
  if (!first || !last || !low) return words.title;
  return fillTemplate(words.label, {
    first: formatShortDay(first),
    last: formatShortDay(last),
    lowest: low.score,
    lowestDay: formatShortDay(low.day),
    latest: days.at(-1)?.score ?? low.score,
    threshold: trend.threshold,
  });
}

export function healthTrendTable(
  trend: DataHealthTrend,
  words: TrendWords,
  dash: string,
): ChartTableData {
  return {
    caption: words.caption,
    columns: [words.day, words.score],
    rows: trend.days.map((each) => ({
      label: formatShortDay(each.day),
      cells: [
        each.score === null
          ? `${dash} ${each.missing_reason?.text ?? words.missing}`
          : String(each.score),
      ],
    })),
  };
}

export function healthTrendLine(trend: DataHealthTrend, words: TrendWords) {
  const below = scored(trend).filter((each) => each.score < trend.threshold);
  if (below.length === 0) return words.allAbove;
  return plural(below.length, words.belowOne, words.belowOther);
}
// J21's data-health chart (J21 §4, §12): the 14 days with gaps for missing ones, its sentence, its table and the line under it.
