import type { FieldErrors } from "react-hook-form";

import type { NewReportWords } from "../lib/new-report-words";
import type { NewReportValues } from "../schemas/new-report-schema";

export type FieldKey = keyof NewReportValues;

export type FieldsProps = {
  values: NewReportValues;
  errors: FieldErrors<NewReportValues>;
  busy: boolean;
  words: NewReportWords;
  set: <K extends FieldKey>(field: K, value: NewReportValues[K]) => void;
};

export const errorOf = (
  errors: FieldErrors<NewReportValues>,
  field: FieldKey,
): string | undefined => {
  const found = errors[field];
  return typeof found?.message === "string" ? found.message : undefined;
};
// The props every O10 field part takes: the values, their errors, the words, whether a write runs, and the setter that clears an error.
