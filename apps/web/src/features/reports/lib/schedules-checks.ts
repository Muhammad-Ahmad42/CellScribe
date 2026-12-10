import type { FieldValues, Resolver } from "react-hook-form";

import { issuesToErrors } from "@/lib/forms";

import type {
  RuleValues,
  ScheduleValues,
} from "../schemas/schedules-form-schema";
import type { SchedulesWords } from "./schedules-words";

type Issue = { path: string[]; message: string; code: string };
type Check = [boolean, string, string];

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DECIMAL = /^\d+(\.\d{1,2})?$/;

const issuesOf = (checks: Check[]): Issue[] =>
  checks
    .filter(([failed]) => failed)
    .map(([, field, message]) => ({ path: [field], message, code: "invalid" }));

function whenChecks(values: ScheduleValues, words: SchedulesWords): Check[] {
  const shared = words.shared.problems;
  const name = values.name.trim();
  return [
    [
      name.length > 0 && (name.length < 2 || name.length > 80),
      "name",
      words.problems.nameLength,
    ],
    [
      values.cadence === "weekly" && !values.weekday,
      "weekday",
      shared.weekdayMissing,
    ],
    [
      values.cadence === "monthly" && !values.monthDay,
      "monthDay",
      shared.monthDayMissing,
    ],
    [!TIME.test(values.time), "time", shared.timeFormat],
  ];
}

export function checkSchedule(
  values: ScheduleValues,
  words: SchedulesWords,
): Issue[] {
  const { problems } = words;
  const shared = words.shared.problems;
  const wait = Number(values.waitMinutes);
  return issuesOf([
    ...whenChecks(values, words),
    [
      values.covers === "groups" && values.groupIds.length === 0,
      "groupIds",
      shared.groupsMissing,
    ],
    [
      values.kpis === "chosen" && values.kpiSlots.length === 0,
      "kpiSlots",
      problems.kpisMissing,
    ],
    [!values.listId, "listId", shared.listMissing],
    [!values.excel && !values.pdf, "excel", shared.formatsMissing],
    [
      !/^\d+$/.test(values.waitMinutes) || wait < 0 || wait > 360,
      "waitMinutes",
      problems.waitRange,
    ],
  ]);
}

export function checkRule(
  values: RuleValues,
  unit: string | null,
  words: SchedulesWords,
): Issue[] {
  const { problems } = words;
  const raw = values.threshold.trim();
  const number = Number(raw);
  const percent = unit === "%";
  return issuesOf([
    [!values.groupId, "groupId", problems.groupMissing],
    [!values.slot, "slot", problems.kpiMissing],
    [raw === "", "threshold", problems.limitMissing],
    [raw !== "" && !/^\d+(\.\d+)?$/.test(raw), "threshold", problems.limitZero],
    [raw !== "" && !DECIMAL.test(raw), "threshold", problems.limitDecimals],
    [
      percent && DECIMAL.test(raw) && number > 100,
      "threshold",
      problems.limitPercent,
    ],
    [!values.listId, "listId", words.shared.problems.listMissing],
  ]);
}

export function resolverOf<T extends FieldValues>(
  check: (values: T) => Issue[],
): Resolver<T> {
  return (values) => {
    const issues = check(values);
    if (!issues.length) return { values, errors: {} };
    return { values: {}, errors: issuesToErrors<T>(issues) };
  };
}
// J12's field rules (J12 §6): the schedule's and the rule's checks on submit, each failure its field's message, the first per field kept.
