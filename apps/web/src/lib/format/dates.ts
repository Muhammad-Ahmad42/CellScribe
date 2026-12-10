import { toInstant, zonedFormat } from "./zone";

const DAY_TIME_ZONE = "UTC";

function noonOf(day: string): number {
  return Date.parse(`${day}T12:00:00Z`);
}

function partsOf(format: Intl.DateTimeFormat, instant: number) {
  const parts = format.formatToParts(instant);
  return (type: string) =>
    parts.find((each) => each.type === type)?.value ?? "";
}

export function formatClock(value: string | number, zone: string): string {
  return zonedFormat(zone, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(toInstant(value));
}

export function formatShortDay(day: string): string {
  return zonedFormat(DAY_TIME_ZONE, { day: "numeric", month: "short" }).format(
    noonOf(day),
  );
}

export function formatDayWithYear(day: string): string {
  return zonedFormat(DAY_TIME_ZONE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(noonOf(day));
}

export function formatInstantDay(value: string | number, zone: string): string {
  return zonedFormat(zone, { day: "numeric", month: "short" }).format(
    toInstant(value),
  );
}

export function formatInstantDayWithYear(
  value: string | number,
  zone: string,
): string {
  return zonedFormat(zone, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(toInstant(value));
}

export function formatLongDate(value: string | number, zone: string): string {
  const part = partsOf(
    zonedFormat(zone, {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    toInstant(value),
  );
  return [part("weekday"), part("day"), part("month"), part("year")].join(" ");
}
// Dates and clock times as the screens write them (06 §12): "06:38", "17 Nov", "17 Nov 2026", "Wednesday 18 Nov 2026".
