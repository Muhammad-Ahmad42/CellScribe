import {
  fillTemplate,
  formatFigure,
  formatNumber,
  isWordUnit,
  waitingTime,
} from "@/lib/format";

export {
  fillTemplate as fillWords,
  formatClock as timeText,
  formatCount as countText,
  formatInstantDay as dayInZone,
  formatShortDay as dayText,
} from "@/lib/format";

export const joinDot = (...parts: string[]) => parts.join(" · ");

export const oneDecimal = (value: number) => formatNumber(value, 1);

export function figureText(value: number, unit: string): string {
  return unit && unit !== "count"
    ? formatFigure(value, unit)
    : formatNumber(value);
}

export function pairText(
  value: number,
  normal: number,
  unit: string,
): [string, string] {
  const second = isWordUnit(unit)
    ? formatNumber(normal)
    : figureText(normal, unit);
  return [figureText(value, unit), second];
}

export function waitedText(
  since: string,
  at: number,
  words: { minutes: string; hours: string; days: string },
): string {
  const { unit, count } = waitingTime(since, at);
  return fillTemplate(words[unit], { count });
}
// The worklist's figures and times on top of lib/format: counts and units as drawn, the now and normal pair, time waiting.
