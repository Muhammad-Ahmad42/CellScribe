import type { Schedule } from "../schemas/schedules-schema";

const OFFSET_MS = 3 * 3_600_000;
const DAY_MS = 86_400_000;

type When = Pick<Schedule, "cadence" | "weekday" | "month_day" | "at_local">;

function atTime(localDay: Date, time: string): Date {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  const day = new Date(localDay);
  day.setUTCHours(hour, minute, 0, 0);
  return day;
}

function monthly(local: Date, when: When): Date {
  const day = when.month_day ?? 1;
  const first = atTime(local, when.at_local);
  first.setUTCDate(day);
  if (first.getTime() > local.getTime()) return first;
  first.setUTCMonth(first.getUTCMonth() + 1, day);
  return first;
}

function daily(local: Date, when: When): Date {
  let next = atTime(local, when.at_local);
  const wanted = when.cadence === "weekly" ? (when.weekday ?? 1) : null;
  const isoDay = (date: Date) => ((date.getUTCDay() + 6) % 7) + 1;
  while (
    next.getTime() <= local.getTime() ||
    (wanted !== null && isoDay(next) !== wanted)
  ) {
    next = new Date(next.getTime() + DAY_MS);
  }
  return next;
}

export function nextDueOf(when: When, nowMs: number): string {
  const local = new Date(nowMs + OFFSET_MS);
  const next =
    when.cadence === "monthly" ? monthly(local, when) : daily(local, when);
  return new Date(next.getTime() - OFFSET_MS).toISOString();
}
// Mock only: a schedule's next send after now, cut in North region's zone (Asia/Riyadh, UTC+03:00, no daylight saving), in UTC.
