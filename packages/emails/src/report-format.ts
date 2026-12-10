const LOCALE = "en-GB";

export interface DayPeriod {
  from: string;
  to: string;
}

function dayParts(day: string): { day: string; month: string; year: string; monthLong: string } {
  const date = new Date(`${day}T12:00:00Z`);
  const format = (options: Intl.DateTimeFormatOptions): string => new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...options }).format(date);
  return { day: format({ day: "numeric" }), month: format({ month: "short" }), year: format({ year: "numeric" }), monthLong: format({ month: "long" }) };
}

export function formatDay(day: string, withYear: boolean): string {
  const parts = dayParts(day);
  return withYear ? `${parts.day} ${parts.month} ${parts.year}` : `${parts.day} ${parts.month}`;
}

export function formatRange({ from, to }: DayPeriod, withYear: boolean): string {
  const start = dayParts(from);
  const end = dayParts(to);
  const yearEnd = withYear ? ` ${end.year}` : "";
  if (start.year !== end.year) return `${formatDay(from, true)} to ${formatDay(to, true)}`;
  if (start.month !== end.month) return `${start.day} ${start.month} to ${end.day} ${end.month}${yearEnd}`;
  return `${start.day} to ${end.day} ${end.month}${yearEnd}`;
}

export function formatMonth(day: string): string {
  const parts = dayParts(day);
  return `${parts.monthLong} ${parts.year}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(value);
}

export function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1] ?? ""}`;
}

export function ordinal(value: number): string {
  const tens = value % 100;
  if (tens >= 11 && tens <= 13) return `${value}th`;
  const suffix = { 1: "st", 2: "nd", 3: "rd" }[value % 10] ?? "th";
  return `${value}${suffix}`;
}
// Day, range, month and number formats for report emails: "17 Nov 2026", "9 to 15 Nov 2026", "October 2026", "4,812".
