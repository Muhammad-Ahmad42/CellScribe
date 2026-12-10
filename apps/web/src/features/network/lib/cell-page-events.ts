import { zonedDay } from "@/lib/format";

import type { CellEvent, CellSeries } from "./cell-page-types";

export function eventMarkersOf(
  series: CellSeries,
  events: readonly CellEvent[],
  zone: string,
) {
  const days = series.points.map((point) => point.day);
  const marked = new Set(
    events.flatMap((event) => {
      const index = days.indexOf(zonedDay(event.at, zone));
      return index < 0 ? [] : [index];
    }),
  );
  return [...marked].sort((a, b) => a - b).map((index) => ({ index }));
}

export function markedCount(
  series: CellSeries,
  events: readonly CellEvent[],
  zone: string,
): number {
  const days = new Set(series.points.map((point) => point.day));
  return events.filter((event) => days.has(zonedDay(event.at, zone))).length;
}
// D5's markers (D5 §4, §12): one per day that holds a change, alarm or KPI drop in the workspace's zone, and how many events they mark.
