import { zonedDay } from "@/lib/format";

const CLOCK = /^(\d{2}):(\d{2})$/;
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

function wallClock(instant: number, zone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const part = (type: string) =>
    Number(parts.find((each) => each.type === type)?.value ?? 0);
  return Date.UTC(
    part("year"),
    part("month") - 1,
    part("day"),
    part("hour"),
    part("minute"),
  );
}

export function zonedInstant(
  day: string,
  time: string,
  zone: string,
): number | null {
  const date = DAY.exec(day);
  const clock = CLOCK.exec(time);
  if (!date || !clock) return null;
  const guess = Date.UTC(
    Number(date[1]),
    Number(date[2]) - 1,
    Number(date[3]),
    Number(clock[1]),
    Number(clock[2]),
  );
  const first = guess - (wallClock(guess, zone) - guess);
  return guess - (wallClock(first, zone) - first);
}

export function zonedTime(instant: number, zone: string): string {
  return new Date(wallClock(instant, zone)).toISOString().slice(11, 16);
}

export function zonedToday(instant: number, zone: string): string {
  return zonedDay(instant, zone);
}
// D9's date and time read in the workspace's zone (D9 §6): the UTC instant they stand for, and the zone's day and time now.
