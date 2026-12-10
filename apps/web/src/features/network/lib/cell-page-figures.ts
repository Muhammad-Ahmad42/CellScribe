import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatFigure,
  formatInstantDayWithYear,
  formatNumber,
  shiftDay,
} from "@/lib/format";

import type { CellPeriod, MissingReason } from "./cell-page-types";

export { fillTemplate as fill, formatDayWithYear as dayText };

export const PERIOD_DAYS: Readonly<Record<CellPeriod, number>> = {
  "14": 14,
  "28": 28,
  "90": 90,
};

export function periodRange(asOf: string, period: CellPeriod) {
  return { from: shiftDay(asOf, 1 - PERIOD_DAYS[period]), to: asOf };
}

export const nextDay = (day: string, step: number) => shiftDay(day, step);

export function figureText(value: number, unit: string): string {
  return unit && unit !== "count"
    ? formatFigure(value, unit)
    : formatNumber(value);
}

export function rangeEdges(low: number, high: number, unit: string) {
  const bare = unit === "%" ? formatNumber(low) : figureText(low, unit);
  return { low: bare, high: figureText(high, unit) };
}

export type Shown = { text: string; reason: string | null };

export function shownFigure(
  value: number | null,
  unit: string,
  missing: MissingReason | null | undefined,
  dash: string,
): Shown {
  if (value === null) return { text: dash, reason: missing?.text ?? null };
  return { text: figureText(value, unit), reason: null };
}

export function pairText(
  value: number | null,
  normal: number | null,
  unit: string,
  words: { pair: string; dash: string },
): string {
  const now = value === null ? words.dash : figureText(value, unit);
  const usual = normal === null ? words.dash : figureText(normal, unit);
  return fillTemplate(words.pair, { value: now, normal: usual });
}

export function instantText(at: string, zone: string, template: string) {
  return fillTemplate(template, {
    day: formatInstantDayWithYear(at, zone),
    time: formatClock(at, zone),
  });
}

export const hourLabel = (hour: number | null) =>
  `${String(hour ?? 0).padStart(2, "0")}:00`;
// D5's figures and dates on top of lib/format: periods to dates, figures with units, dashes with their reasons, times in the zone.
