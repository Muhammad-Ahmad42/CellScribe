import { toInstant, zonedFormat } from "./zone";

const A_MONDAY = 1;

export function weekdayName(weekday: number): string {
  const day = Date.UTC(2024, 0, A_MONDAY + weekday - 1);
  return zonedFormat("UTC", { weekday: "long" }).format(day);
}

export function formatShortWeekday(
  value: string | number,
  zone: string,
): string {
  return zonedFormat(zone, { weekday: "short" }).format(toInstant(value));
}
// Weekdays (06 §12; B7 §6): a weekday's name from its number, 1 for Monday to 7 for Sunday, and an instant's short weekday in a zone.
