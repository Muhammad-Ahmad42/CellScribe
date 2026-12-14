export type TimeParts = {
  day: string;
  date: string;
  fullDate: string;
  time: string;
};

function part(
  iso: string,
  zone: string,
  options: Intl.DateTimeFormatOptions,
  locale = "en-GB",
): string {
  return new Intl.DateTimeFormat(locale, { timeZone: zone, ...options }).format(
    new Date(iso),
  );
}

export function timeParts(iso: string, zone: string): TimeParts {
  return {
    day: part(
      iso,
      zone,
      { year: "numeric", month: "2-digit", day: "2-digit" },
      "en-CA",
    ),
    date: part(iso, zone, { day: "numeric", month: "short" }),
    fullDate: part(iso, zone, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    time: part(iso, zone, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }),
  };
}

export function isSameDay(iso: string, other: string, zone: string): boolean {
  return timeParts(iso, zone).day === timeParts(other, zone).day;
}
// Splits an instant into the date and time parts K9 shows, in the workspace's zone.
