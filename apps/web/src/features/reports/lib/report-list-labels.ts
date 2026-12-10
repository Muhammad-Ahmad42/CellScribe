import {
  fillTemplate,
  formatDayWithYear,
  formatShortDay,
  pluralTemplate,
  zonedDay,
  type ZoneClock,
} from "@/lib/format";

import type { Report } from "../schemas/report-schema";
import type { ReportListWords } from "./report-list-words";

const MORE_FROM = 3;

function lastOfMonth(day: string): number {
  const [year, month] = day.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, month ?? 1, 0)).getUTCDate();
}

function isCalendarMonth({ from, to }: Report["period"]): boolean {
  const same = from.slice(0, 7) === to.slice(0, 7);
  return (
    same && from.endsWith("-01") && Number(to.slice(8)) === lastOfMonth(to)
  );
}

function dayText(day: string, thisYear: string): string {
  return day.startsWith(thisYear)
    ? formatShortDay(day)
    : formatDayWithYear(day);
}

export function periodText(
  period: Report["period"],
  clock: ZoneClock,
  words: ReportListWords,
): string {
  const { from, to } = period;
  const thisYear = zonedDay(clock.now, clock.zone).slice(0, 4);
  if (from === to) return dayText(from, thisYear);
  if (isCalendarMonth(period)) {
    return formatDayWithYear(from).replace(/^\d+ /, "");
  }
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  const start = sameMonth ? String(Number(from.slice(8))) : undefined;
  const first = start ?? (sameYear ? formatShortDay(from) : dayText(from, ""));
  return fillTemplate(words.range, { from: first, to: dayText(to, thisYear) });
}

export function scopeText(
  scope: Report["scope"],
  words: ReportListWords,
): { text: string; tip: string | null } {
  if (scope.kind === "all") return { text: words.scope.all, tip: null };
  if (scope.kind === "list") {
    const text = pluralTemplate(words.scope.cells, scope.cell_count);
    return { text, tip: null };
  }
  const names = scope.groups.map(({ name }) => name);
  if (names.length < MORE_FROM) return { text: names.join(", "), tip: null };
  const [first = "", ...rest] = names;
  const count = rest.length;
  return {
    text: fillTemplate(words.scope.more, { first, count }),
    tip: rest.join(", "),
  };
}
// G1's period and scope text (G1 §4, §6): one day, a month, a range, the groups named, "and 2 more" or a count of cells.
