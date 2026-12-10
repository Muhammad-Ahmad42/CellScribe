import {
  fillTemplate,
  formatClock,
  formatFigure,
  formatInstantDayWithYear,
  formatShortWeekday,
} from "@/lib/format";

import type { EnergyWindow, Guardrail } from "../schemas/energy-schema";
import type { EnergyWords } from "./energy-words";

const A_MONDAY = Date.UTC(2024, 0, 1, 12);
const DAY_MS = 86_400_000;

const dayName = (weekday: number) =>
  formatShortWeekday(A_MONDAY + (weekday - 1) * DAY_MS, "UTC");

const hourText = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

function daysText(weekdays: readonly number[], words: EnergyWords): string {
  const sorted = weekdays.toSorted((a, b) => a - b);
  const first = sorted[0] ?? 1;
  const last = sorted.at(-1) ?? first;
  const unbroken = last - first === sorted.length - 1;
  if (sorted.length > 2 && unbroken) {
    return fillTemplate(words.window.range, {
      first: dayName(first),
      last: dayName(last),
    });
  }
  return sorted.map(dayName).join(", ");
}

export function windowText(
  window: EnergyWindow | null,
  zone: string,
  words: EnergyWords,
): string {
  if (!window) return words.window.dash;
  return fillTemplate(words.window.format, {
    start: hourText(window.start_hour),
    end: hourText(window.end_hour),
    days: daysText(window.weekdays, words),
    zone,
  });
}

export function nowText({ now, unit }: Guardrail, words: EnergyWords): string {
  return now === null ? words.window.dash : formatFigure(now, unit);
}

export function momentLine(
  template: string,
  instant: string,
  zone: string,
): string {
  return fillTemplate(template, {
    day: formatInstantDayWithYear(instant, zone),
    time: formatClock(instant, zone),
    zone,
  });
}
// D13's figures and times (D13 §6): the window by days and hours, a guardrail's value or a dash, and the day and time of the data.
