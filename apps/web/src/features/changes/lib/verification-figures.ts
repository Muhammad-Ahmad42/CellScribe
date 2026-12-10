import {
  fillTemplate,
  formatClock,
  formatCount,
  formatFigure,
  formatInstantDay,
  formatInstantDayWithYear,
  formatNumber,
} from "@/lib/format";

export const fill = fillTemplate;

const MINUS = "−";

function digitsFor(unit: string, value: number): number {
  if (unit === "ms") return 0;
  if (unit === "%" && Math.abs(value) < 1 && value !== 0) return 2;
  return 1;
}

export function figureText(value: number, unit: string): string {
  const shown = formatFigure(Math.abs(value), unit, digitsFor(unit, value));
  return value < 0 ? `${MINUS}${shown}` : shown;
}

export function differenceText(
  value: number,
  unit: string,
  points: string,
): string {
  const word = unit === "points" ? points : unit;
  const digits = digitsFor(unit === "points" ? "%" : unit, value);
  const size = formatNumber(Math.abs(value), digits);
  const sign = value > 0 ? "+" : value < 0 ? MINUS : "";
  return word === "%" ? `${sign}${size}%` : `${sign}${size} ${word}`;
}

export function pText(value: number): string {
  if (value < 0.001) return "< 0.001";
  return formatNumber(value, value < 0.01 ? 3 : 2);
}

export const countText = formatCount;

export function dayTime(value: string, zone: string) {
  return { day: formatInstantDay(value, zone), time: formatClock(value, zone) };
}

export function longDayTime(value: string, zone: string) {
  return {
    day: formatInstantDayWithYear(value, zone),
    time: formatClock(value, zone),
    zone,
  };
}
// D10's figures (06 §12): each figure with its unit, a signed change ("+17.5 points"), a p-value, and days and times in the zone.
