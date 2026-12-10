import type { Resolver } from "react-hook-form";

import { issuesToErrors } from "@/lib/forms";

import type { VisitFormValues } from "../schemas/visits-form-schema";
import type { VisitsFormWords } from "./visits-form-words";

export type VisitIssue = { path: [keyof VisitFormValues]; message: string };

export type CheckContext = { today: string; words: VisitsFormWords };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_REASON = 120;

function reasonIssue(reason: string, { words }: CheckContext) {
  const { problems } = words;
  if (!reason.trim()) return problems.reason;
  return reason.trim().length > MAX_REASON ? problems.reasonLong : null;
}

function dayIssue(day: string, { today, words }: CheckContext) {
  if (!day) return words.problems.day;
  return day < today ? words.problems.dayPast : null;
}

function cellsIssue(cells: VisitFormValues["cells"], { words }: CheckContext) {
  if (!cells.length) return words.problems.cells;
  const sites = new Set(cells.map(({ site }) => site));
  return sites.size > 1 ? words.problems.oneSite : null;
}

export function checkVisit(
  values: VisitFormValues,
  context: CheckContext,
): VisitIssue[] {
  const { problems } = context.words;
  const found: [keyof VisitFormValues, string | null][] = [
    [
      "changeId",
      values.kind === "change" && !values.changeId ? problems.change : null,
    ],
    ["cells", cellsIssue(values.cells, context)],
    ["reason", reasonIssue(values.reason, context)],
    ["day", dayIssue(values.day, context)],
    ["time", TIME.test(values.time) ? null : problems.time],
    ["planId", values.planId ? null : problems.plan],
  ];
  return found.flatMap(([field, message]) =>
    message ? [{ path: [field] as [keyof VisitFormValues], message }] : [],
  );
}

export function visitResolver(
  context: CheckContext,
): Resolver<VisitFormValues> {
  return (values) => {
    const issues = checkVisit(values, context);
    if (!issues.length) return { values, errors: {} };
    const coded = issues.map((issue) => ({ ...issue, code: "invalid" }));
    return { values: {}, errors: issuesToErrors<VisitFormValues>(coded) };
  };
}
// K13's form rules (K13 §8): each failed check is its field's message; they run when the form is sent, with the others' values.
