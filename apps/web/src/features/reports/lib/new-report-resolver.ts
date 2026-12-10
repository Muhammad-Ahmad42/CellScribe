import type { Resolver } from "react-hook-form";

import { issuesToErrors } from "@/lib/forms";

import type { NewReportValues } from "../schemas/new-report-schema";
import { checkReport } from "./new-report-checks";
import type { NewReportWords } from "./new-report-words";

export type ResolverContext = { words: NewReportWords; yesterday: string };

export function newReportResolver(
  context: ResolverContext,
): Resolver<NewReportValues> {
  return (values) => {
    const { words, yesterday } = context;
    const issues = checkReport(values, {
      yesterday,
      words: words.problems,
      scheduleCells: words.covers.scheduleLine,
    });
    if (!issues.length) return { values, errors: {} };
    const coded = issues.map((issue) => ({ ...issue, code: "invalid" }));
    return { values: {}, errors: issuesToErrors<NewReportValues>(coded) };
  };
}
// O10's resolver (O10 §6): the field rules run on submit, each issue becoming its field's error.
