import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  formatShortWeekday,
  weekdayName,
} from "@/lib/format";

import type {
  Setup,
  SetupMailbox,
  SetupSchedule,
} from "../schemas/setup-schema";
import type { CompleteWords } from "./setup-checklist-words";

const dayAndTime = (instant: string, zone: string) => ({
  date: formatInstantDayWithYear(instant, zone),
  time: formatClock(instant, zone),
});

export function mailboxLine(
  mailbox: SetupMailbox,
  zone: string,
  words: CompleteWords,
): string {
  const { state, disconnected_at: lost, last_received_at: last } = mailbox;
  if (state === "disconnected" && lost) {
    const time = fillTemplate(words.disconnectedTime, dayAndTime(lost, zone));
    return fillTemplate(words.disconnectedAt, { time });
  }
  return last
    ? fillTemplate(words.lastEmail, dayAndTime(last, zone))
    : words.noEmail;
}

export function cadenceOf(
  schedule: SetupSchedule,
  words: CompleteWords,
): string {
  const { cadence, at_local: time, weekday, month_day: day } = schedule;
  if (cadence === "weekly" && weekday !== null) {
    const name = weekdayName(weekday);
    return fillTemplate(words.weekly, { weekday: name, time });
  }
  if (cadence === "monthly" && day !== null) {
    return fillTemplate(words.monthly, { day, time });
  }
  return fillTemplate(words.daily, { time });
}

export const scheduleLine = (schedule: SetupSchedule, words: CompleteWords) =>
  fillTemplate(words.scheduleLine, {
    cadence: cadenceOf(schedule, words),
    list: schedule.recipient_list_name,
  });

export function formatsLine(
  { formats }: SetupSchedule,
  words: CompleteWords,
): string {
  const named = (["xlsx", "pdf"] as const).filter((each) =>
    formats.includes(each),
  );
  const [first, second] = named.map((each) => words[each]);
  if (!first || !second) return first ?? "";
  return fillTemplate(words.formatPair, { first, second });
}

export const firstReportTime = (
  instant: string,
  zone: string,
  words: CompleteWords,
) =>
  fillTemplate(words.firstReportAt, {
    weekday: formatShortWeekday(instant, zone),
    ...dayAndTime(instant, zone),
  });

export const optionalOpen = (setup: Setup): number =>
  setup.steps.filter(({ required, state }) => !required && state !== "done")
    .length;
// What now runs, in words (B7 §6, §8): the mailbox's line, a schedule's cadence, list and formats, the first report, the open steps.
