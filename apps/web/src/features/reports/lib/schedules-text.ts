import {
  fillTemplate,
  formatClock,
  formatFigure,
  formatInstantDay,
  formatInstantDayWithYear,
  weekdayName,
  zonedDay,
} from "@/lib/format";

import type { AlertRule, Schedule } from "../schemas/schedules-schema";
import type { SchedulesWords } from "./schedules-words";

export type Moment = { date: string; time: string; label: string };

const ordinals = new Intl.PluralRules("en", { type: "ordinal" });

export function ordinalOf(day: number, words: SchedulesWords) {
  const forms = words.shared.schedule.ordinal;
  const form = ordinals.select(day);
  const template =
    form === "one" || form === "two" || form === "few"
      ? forms[form]
      : forms.other;
  return fillTemplate(template, { n: day });
}

export function momentOf(
  at: string,
  zone: string,
  now: number,
  words: SchedulesWords,
): Moment {
  const sameYear =
    zonedDay(at, zone).slice(0, 4) === zonedDay(now, zone).slice(0, 4);
  const date = sameYear
    ? formatInstantDay(at, zone)
    : formatInstantDayWithYear(at, zone);
  const time = formatClock(at, zone);
  const label = fillTemplate(words.card.timeName, { date, time, zone });
  return { date, time, label };
}

export function whenOf(schedule: Schedule, words: SchedulesWords) {
  const text = words.schedules;
  const time = schedule.at_local;
  if (schedule.cadence === "weekly") {
    const day = weekdayName(schedule.weekday ?? 1);
    return fillTemplate(text.whenWeekly, { day, time });
  }
  if (schedule.cadence === "monthly") {
    const day = ordinalOf(schedule.month_day ?? 1, words);
    return fillTemplate(text.whenMonthly, { day, time });
  }
  return fillTemplate(text.whenDaily, { time });
}

export function coversOf(schedule: Schedule, words: SchedulesWords) {
  const { groups } = schedule.scope;
  if (groups === "all") return words.schedules.allCells;
  const names = groups.map(({ name }) => name);
  if (names.length < 3) return names.join(", ");
  return fillTemplate(words.schedules.groupsMore, {
    first: names[0] ?? "",
    count: names.length - 1,
  });
}

export function formatsOf(schedule: Schedule, words: SchedulesWords) {
  const text = words.schedules;
  const excel = schedule.formats.includes("xlsx");
  const pdf = schedule.formats.includes("pdf");
  const dark = schedule.pdf_theme === "dark";
  if (excel && pdf) return dark ? text.excelPdfDark : text.excelPdf;
  if (pdf) return dark ? text.pdfDark : text.pdf;
  return text.excel;
}

export function metaOf(schedule: Schedule, words: SchedulesWords) {
  const to = fillTemplate(words.schedules.to, {
    list: schedule.recipient_list.name,
  });
  const parts = [whenOf(schedule, words), coversOf(schedule, words), to];
  return [...parts, formatsOf(schedule, words)].join(" · ");
}

export function limitOf(rule: AlertRule) {
  const figure = formatFigure(rule.threshold, rule.kpi.unit);
  return figure;
}

export function ruleTitleOf(rule: AlertRule, words: SchedulesWords) {
  const template =
    rule.operator === "below" ? words.rules.titleBelow : words.rules.titleAbove;
  return fillTemplate(template, {
    group: rule.group.name,
    kpi: rule.kpi.name,
    limit: limitOf(rule),
  });
}

export function pausedLineOf(
  item: { paused_at: string | null; paused_by: { name: string } | null },
  zone: string,
  words: SchedulesWords,
): string | null {
  if (!item.paused_at) return null;
  return fillTemplate(words.card.pausedBy, {
    name: item.paused_by?.name ?? "",
    date: formatInstantDay(item.paused_at, zone),
  });
}

export const kindLabelOf = (schedule: Schedule, words: SchedulesWords) =>
  words.schedules[schedule.cadence];
// J12's card text (J12 §6, §8): when a schedule runs, what it covers, its formats, a rule's title, and times in the workspace's zone.
