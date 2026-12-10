import { reportKindValues } from "@cellscribe/contracts";
import { createParser, parseAsArrayOf, parseAsStringLiteral } from "nuqs";

import type {
  ReportFilters,
  ReportStateFilter,
} from "../schemas/report-filters";
import type { ReportKind } from "../schemas/report-schema";

export const STATE_VALUES = ["ready", "generating", "failed"] as const;
export const KIND_ADDRESS: Record<ReportKind, string> = {
  daily: "daily",
  weekly: "weekly",
  monthly: "monthly",
  on_demand: "on-demand",
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const parseAsDay = createParser({
  parse: (value) => (DAY.test(value) ? value : null),
  serialize: (value) => value,
});

const parseAsKind = createParser<ReportKind>({
  parse: (value) =>
    reportKindValues.find((kind) => KIND_ADDRESS[kind] === value) ?? null,
  serialize: (kind) => KIND_ADDRESS[kind],
});

export const REPORTS_QUERY = {
  state: parseAsStringLiteral(STATE_VALUES),
  kind: parseAsArrayOf(parseAsKind),
  day: parseAsDay,
};

export type ReportsQuery = {
  state: ReportStateFilter | null;
  kind: readonly ReportKind[] | null;
  day: string | null;
};

export function toggledKinds(
  held: ReportsQuery["kind"],
  value: ReportKind,
): ReportKind[] | null {
  const now = held ?? [];
  const next = now.includes(value)
    ? now.filter((each) => each !== value)
    : [...now, value];
  return next.length > 0 ? next : null;
}

export function filtersOf(query: ReportsQuery, limit: number): ReportFilters {
  const kind = query.kind?.length ? query.kind : undefined;
  return {
    state: query.state ?? undefined,
    kind,
    day: query.day ?? undefined,
    limit,
  };
}
// G1's filters in the address (G1 §6): state, kind and day with nuqs' parsers, and the service's filters they stand for.
