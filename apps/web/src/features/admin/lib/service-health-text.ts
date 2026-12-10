import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  formatInstantDayWithYear,
  type ZoneClock,
  zonedDay,
} from "@/lib/format";

import type { ServiceHealthWords } from "./service-health-words";

const MINUTE_MS = 60 * 1000;

export type Clock = ZoneClock;

export function clockText(at: string, { zone }: Clock): string {
  return formatClock(at, zone);
}

export function momentText(
  at: string,
  clock: Clock,
  words: Pick<ServiceHealthWords, "today" | "dayTime">,
): string {
  const time = formatClock(at, clock.zone);
  if (zonedDay(at, clock.zone) === zonedDay(clock.now, clock.zone)) {
    return fillTemplate(words.today, { time });
  }
  const day = formatInstantDay(at, clock.zone);
  return fillTemplate(words.dayTime, { day, time });
}

export function dayTimeText(at: string, clock: Clock, template: string) {
  return fillTemplate(template, {
    day: formatInstantDay(at, clock.zone),
    time: formatClock(at, clock.zone),
  });
}

export function longDayText(at: string, { zone }: Clock): string {
  return formatInstantDayWithYear(at, zone);
}

export function minutesSince(at: string, { now }: Clock): number {
  return Math.max(0, Math.floor((now - Date.parse(at)) / MINUTE_MS));
}

export function money(amount: number, currency: string): string {
  return `${currency} ${amount.toFixed(2)}`;
}

export function lateText(
  minutes: number,
  alerts: ServiceHealthWords["alerts"],
): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return fillTemplate(alerts.minutes, { minutes: rest });
  return fillTemplate(alerts.hoursMinutes, { hours, minutes: rest });
}

export const plural = (count: number, one: string, other: string) =>
  fillTemplate(count === 1 ? one : other, { count });
// J21's times, figures and counts (J21 §6): clock times in the workspace's zone, "Today 06:12", money with its ISO code, late spans.
