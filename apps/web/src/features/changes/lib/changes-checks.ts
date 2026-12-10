import type { Resolver } from "react-hook-form";

import { issuesToErrors } from "@/lib/forms";

import {
  REFERENCE_MAX,
  type RegisterField,
  type RegisterValues,
  ROLLBACK_MAX,
  SUMMARY_MAX,
  WINDOW_MAX,
  WINDOW_MIN,
} from "../schemas/changes-register-schema";
import type { ChangesWords } from "./changes-words";

export type RegisterIssue = { path: [RegisterField]; message: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const WHOLE = /^\d+$/;

function windowOk(value: string): boolean {
  if (!WHOLE.test(value.trim())) return false;
  const days = Number(value);
  return days >= WINDOW_MIN && days <= WINDOW_MAX;
}

export function checkRegister(
  values: RegisterValues,
  problems: ChangesWords["problems"],
): RegisterIssue[] {
  const issues: RegisterIssue[] = [];
  const add = (field: RegisterField, message: string) =>
    issues.push({ path: [field], message });
  const summary = values.summary.trim();
  if (!summary) add("summary", problems.summaryMissing);
  else if (summary.length > SUMMARY_MAX) add("summary", problems.summaryLong);
  if (!values.cells.length) add("cells", problems.cellsMissing);
  if (!DAY.test(values.date)) add("date", problems.dateMissing);
  if (!CLOCK.test(values.time)) add("time", problems.timeMissing);
  if (!windowOk(values.window)) add("window", problems.window);
  if (values.rollback.length > ROLLBACK_MAX) {
    add("rollback", problems.rollbackLong);
  }
  if (values.reference.trim().length > REFERENCE_MAX) {
    add("reference", problems.referenceLong);
  }
  return issues;
}

export function registerResolver(
  problems: ChangesWords["problems"],
): Resolver<RegisterValues> {
  return (values) => {
    const issues = checkRegister(values, problems);
    if (!issues.length) return { values, errors: {} };
    const coded = issues.map((issue) => ({ ...issue, code: "invalid" }));
    return { values: {}, errors: issuesToErrors<RegisterValues>(coded) };
  };
}
// D9's field rules (D9 §8, Q4): each failed check with its message, and the resolver that runs them on submit.
