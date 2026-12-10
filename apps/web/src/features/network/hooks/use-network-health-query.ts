"use client";

import { severityValues } from "@cellscribe/contracts";
import {
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import { useCallback, useMemo } from "react";

import type {
  HealthPeriod,
  HealthSeverity,
  NetworkHealthFilters,
} from "../schemas/network-health-schema";

const PERIODS = ["7d", "14d", "28d"] as const;
const DAYS: Record<(typeof PERIODS)[number], HealthPeriod> = {
  "7d": 7,
  "14d": 14,
  "28d": 28,
};

const HEALTH_QUERY = {
  view: parseAsStringLiteral(["table", "map"] as const),
  group: parseAsString,
  band: parseAsArrayOf(parseAsString, ","),
  severity: parseAsArrayOf(parseAsStringLiteral(severityValues), ","),
  kpi: parseAsString,
  cause: parseAsArrayOf(parseAsString, ","),
  period: parseAsStringLiteral(PERIODS).withDefault("14d"),
};

export type HealthView = "heatmap" | "table" | "map";

type Held = [
  string | null,
  string[],
  HealthSeverity[],
  string | null,
  string[],
  HealthPeriod,
];

function filtersFrom(key: string): NetworkHealthFilters {
  const [group, band, severity, kpi, cause, days] = JSON.parse(key) as Held;
  return {
    ...(group ? { group } : {}),
    ...(band.length ? { band } : {}),
    ...(severity.length ? { severity } : {}),
    ...(kpi ? { kpi } : {}),
    ...(cause.length ? { cause } : {}),
    days,
  };
}

function withoutDays(filters: NetworkHealthFilters): NetworkHealthFilters {
  const rest = { ...filters };
  delete rest.days;
  return rest;
}

type Values = ReturnType<typeof useQueryStates<typeof HEALTH_QUERY>>[0];

function useFilters(values: Values) {
  const { group, band, severity, kpi, cause, period } = values;
  const days = DAYS[period];
  const key = JSON.stringify([
    group,
    band ?? [],
    severity ?? [],
    kpi,
    cause ?? [],
    days,
  ]);
  const filters = useMemo(() => filtersFrom(key), [key]);
  const sites = useMemo(() => withoutDays(filters), [filters]);
  const filtered = Boolean(
    band?.length || severity?.length || kpi || cause?.length || days !== 14,
  );
  return { filters, sites, filtered };
}

export function useNetworkHealthQuery() {
  const [query, setQuery] = useQueryStates(HEALTH_QUERY, {
    history: "replace",
  });
  const view: HealthView = query.view ?? "heatmap";
  const chooseGroup = useCallback(
    (next: string | null) =>
      void setQuery({ group: next }, { history: "push" }),
    [setQuery],
  );
  const chooseView = useCallback(
    (next: string) =>
      void setQuery({ view: next === "heatmap" ? null : (next as "table" | "map") }),
    [setQuery],
  );
  const clearFilters = useCallback(
    () =>
      void setQuery({
        band: null,
        severity: null,
        kpi: null,
        cause: null,
        period: null,
      }),
    [setQuery],
  );
  return {
    view,
    group: query.group,
    ...useFilters(query),
    ...{ chooseGroup, chooseView, clearFilters },
  };
}

export type NetworkHealthQuery = ReturnType<typeof useNetworkHealthQuery>;
// D6's address (D6 §1, §7): ?view= (left out for the heatmap), ?group=, and O15's band, severity, KPI, cause and period as comma lists.
