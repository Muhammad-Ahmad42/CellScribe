const LOCALE = "en-GB";

function parts(iso: string, timeZone: string, options: Intl.DateTimeFormatOptions): Record<string, string> {
  const formatted = new Intl.DateTimeFormat(LOCALE, { timeZone, ...options }).formatToParts(new Date(iso));
  return Object.fromEntries(formatted.map((part) => [part.type, part.value]));
}

export function formatDate(iso: string, timeZone: string): string {
  const { day, month, year } = parts(iso, timeZone, { day: "numeric", month: "short", year: "numeric" });
  return `${day} ${month} ${year}`;
}

export function formatDateTime(iso: string, timeZone: string): string {
  const { hour, minute } = parts(iso, timeZone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${formatDate(iso, timeZone)} · ${hour}:${minute}`;
}

export function utcOffset(iso: string, timeZone: string): string {
  const { timeZoneName } = parts(iso, timeZone, { timeZoneName: "longOffset" });
  const offset = (timeZoneName ?? "GMT").replace("GMT", "");
  return offset === "" ? "+00:00" : offset;
}
// Date, time and UTC offset formats for emails: "25 Nov 2026 · 08:40" in a named time zone.
