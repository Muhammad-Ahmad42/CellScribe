import { fill } from "./fill";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ZoneClock {
  zone: string;
  now: number;
}

function dayKey(instant: number, zone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

function clockTime(instant: number, zone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(instant);
}

function shortDay(instant: number, zone: string, withYear: boolean): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(instant);
}

export interface TimeWords {
  yesterday: string;
  dated: string;
}

export function notificationTime(
  createdAt: string,
  { zone, now }: ZoneClock,
  words: TimeWords,
): string {
  const instant = Date.parse(createdAt);
  const time = clockTime(instant, zone);
  const day = dayKey(instant, zone);
  if (day === dayKey(now, zone)) return time;
  if (day === dayKey(now - DAY_MS, zone))
    return fill(words.yesterday, { time });
  const withYear = day.slice(0, 4) !== dayKey(now, zone).slice(0, 4);
  return fill(words.dated, { day: shortDay(instant, zone, withYear), time });
}

export function dayLabel(isoDate: string, { zone, now }: ZoneClock): string {
  const noon = Date.parse(`${isoDate}T12:00:00Z`);
  const withYear = isoDate.slice(0, 4) !== dayKey(now, zone).slice(0, 4);
  return shortDay(noon, "UTC", withYear);
}

export function zoneOffset({ zone, now }: ZoneClock): string {
  const part = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    timeZoneName: "longOffset",
  })
    .formatToParts(now)
    .find((each) => each.type === "timeZoneName");
  const offset = part?.value.replace("GMT", "") || "+00:00";
  return `UTC${offset}`;
}
// O3's times in the workspace zone (P96): the clock time today, yesterday, a short day with its year when older, and the zone's offset.
