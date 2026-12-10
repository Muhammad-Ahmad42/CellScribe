const DAY_MS = 24 * 60 * 60 * 1000;

export interface ZoneClock {
  zone: string;
  now: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

export function zonedFormat(
  zone: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${zone}|${JSON.stringify(options)}`;
  let held = formatters.get(key);
  if (!held) {
    held = new Intl.DateTimeFormat("en-GB", { timeZone: zone, ...options });
    formatters.set(key, held);
  }
  return held;
}

export function toInstant(value: string | number): number {
  return typeof value === "number" ? value : Date.parse(value);
}

export function zonedDay(value: string | number, zone: string): string {
  const parts = zonedFormat(zone, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(toInstant(value));
  const part = (type: string) =>
    parts.find((each) => each.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function zonedHour(value: string | number, zone: string): number {
  const text = zonedFormat(zone, { hour: "2-digit", hourCycle: "h23" }).format(
    toInstant(value),
  );
  return Number.parseInt(text, 10);
}

export function shiftDay(day: string, days: number): string {
  const noon = Date.parse(`${day}T12:00:00Z`) + days * DAY_MS;
  return new Date(noon).toISOString().slice(0, 10);
}

export type DayDistance = "yesterday" | "today" | "tomorrow" | "other";

export function dayDistance(
  value: string | number,
  now: number,
  zone: string,
): DayDistance {
  const day = zonedDay(value, zone);
  const today = zonedDay(now, zone);
  if (day === today) return "today";
  if (day === shiftDay(today, 1)) return "tomorrow";
  if (day === shiftDay(today, -1)) return "yesterday";
  return "other";
}

export function zoneOffset(zone: string, now: number): string {
  const part = zonedFormat(zone, { timeZoneName: "longOffset" })
    .formatToParts(now)
    .find((each) => each.type === "timeZoneName");
  const offset = part?.value.replace("GMT", "").replace("-", "−") || "+00:00";
  return `UTC${offset}`;
}
// Days, hours and offsets in a workspace's time zone (06 §12): the zoned day of an instant, its hour, a day's neighbours.
