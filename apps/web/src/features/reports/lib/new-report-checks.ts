import { fillTemplate, formatDayWithYear, shiftDay } from "@/lib/format";

import type { NewReportValues } from "../schemas/new-report-schema";
import { namesOf } from "../schemas/new-report-schema";
import type { NewReportWords } from "./new-report-words";

export const LONGEST_PERIOD_DAYS = 92;
const CLOCK = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;

export type NewReportIssue = { path: string[]; message: string };

export type CheckContext = {
  yesterday: string;
  words: NewReportWords["problems"];
  scheduleCells: string;
};

function spanOf(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
}

function periodIssues(values: NewReportValues, context: CheckContext) {
  const { firstDay, lastDay } = values;
  const { yesterday, words } = context;
  const limit = fillTemplate(words.dayLimit, {
    day: formatDayWithYear(yesterday),
  });
  const issues: NewReportIssue[] = [];
  if (!firstDay)
    issues.push({ path: ["firstDay"], message: words.firstMissing });
  else if (firstDay > yesterday) {
    issues.push({ path: ["firstDay"], message: limit });
  }
  if (!lastDay) issues.push({ path: ["lastDay"], message: words.lastMissing });
  else if (lastDay > yesterday) {
    issues.push({ path: ["lastDay"], message: limit });
  }
  if (issues.length || lastDay < firstDay) {
    if (!issues.length) {
      issues.push({ path: ["lastDay"], message: words.lastBefore });
    }
    return issues;
  }
  if (spanOf(firstDay, lastDay) > LONGEST_PERIOD_DAYS) {
    issues.push({ path: ["firstDay"], message: words.tooLong });
  }
  return issues;
}

function coverIssues(values: NewReportValues, context: CheckContext) {
  const { words } = context;
  const issues: NewReportIssue[] = [];
  const { covers } = values;
  if (covers === "groups" && values.groupIds.length === 0) {
    issues.push({ path: ["groupIds"], message: words.groupsMissing });
  }
  if (covers === "cells" && namesOf(values.cellNames).length === 0) {
    issues.push({ path: ["cellNames"], message: words.namesMissing });
  }
  if (values.scheduled && covers === "cells") {
    issues.push({ path: ["covers"], message: context.scheduleCells });
  }
  if (values.kpis === "chosen" && values.kpiSlots.length === 0) {
    issues.push({ path: ["kpiSlots"], message: words.kpisMissing });
  }
  return issues;
}

function sendIssues(values: NewReportValues, words: CheckContext["words"]) {
  const issues: NewReportIssue[] = [];
  if (values.scheduled && values.listId === "") {
    issues.push({ path: ["listId"], message: words.listMissing });
  }
  if (values.listId !== "" && !values.excel && !values.pdf) {
    issues.push({ path: ["excel"], message: words.formatsMissing });
  }
  if (!values.scheduled) return issues;
  if (values.cadence === "weekly" && !values.weekday) {
    issues.push({ path: ["weekday"], message: words.weekdayMissing });
  }
  if (values.cadence === "monthly" && !values.monthDay) {
    issues.push({ path: ["monthDay"], message: words.monthDayMissing });
  }
  if (!CLOCK.test(values.time)) {
    issues.push({ path: ["time"], message: words.timeFormat });
  }
  return issues;
}

export function checkReport(
  values: NewReportValues,
  context: CheckContext,
): NewReportIssue[] {
  return [
    ...periodIssues(values, context),
    ...coverIssues(values, context),
    ...sendIssues(values, context.words),
  ];
}

export function yesterdayOf(today: string): string {
  return shiftDay(today, -1);
}
// O10's field rules (O10 §6): the period, cover, KPIs, list, formats and schedule, each issue placed on its field.
