"use client";

import { severityValues } from "@cellscribe/contracts";
import {
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";

import type { FilterName } from "../lib/filters-words";
import {
  type IssueFiltersDraft,
  PERIODS,
} from "../schemas/issue-filters-schema";

export const issueFilterParsers = {
  group: parseAsString,
  band: parseAsArrayOf(parseAsString, ","),
  severity: parseAsArrayOf(parseAsStringLiteral(severityValues), ","),
  kpi: parseAsString,
  cause: parseAsArrayOf(parseAsString, ","),
  period: parseAsStringLiteral(PERIODS).withDefault("14d"),
};

export function useIssueFilters() {
  const [values, setValues] = useQueryStates(issueFilterParsers, {
    history: "push",
  });
  const filters: IssueFiltersDraft = {
    group: values.group ?? "",
    band: values.band ?? [],
    severity: values.severity ?? [],
    kpi: values.kpi ?? "",
    cause: values.cause ?? [],
    period: values.period,
  };
  const apply = (draft: IssueFiltersDraft) =>
    setValues({
      group: draft.group || null,
      band: draft.band.length ? draft.band : null,
      severity: draft.severity.length ? draft.severity : null,
      kpi: draft.kpi || null,
      cause: draft.cause.length ? draft.cause : null,
      period: draft.period,
    });
  const remove = (name: FilterName) => setValues({ [name]: null });
  const drop = (names: readonly FilterName[]) =>
    setValues(Object.fromEntries(names.map((name) => [name, null])), {
      history: "replace",
    });
  return { filters, apply, remove, drop };
}

export type IssueFiltersView = ReturnType<typeof useIssueFilters>;
// O15's shared parsers (O15 §1): group, band, severity, KPI, cause and period in the address as comma lists, applied in one step.
