"use client";

import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import { useCallback, useMemo } from "react";

import type { ForecastFilters } from "../schemas/forecast-schema";

const FORECAST_QUERY = {
  group: parseAsString,
  cell: parseAsInteger,
  view: parseAsStringLiteral(["table"] as const),
};

export function useForecastQuery() {
  const [query, setQuery] = useQueryStates(FORECAST_QUERY, {
    history: "replace",
  });
  const { group, cell } = query;
  const view: "chart" | "table" = query.view === "table" ? "table" : "chart";
  const filters = useMemo<ForecastFilters>(
    () => (group ? { group } : {}),
    [group],
  );
  const chooseGroup = useCallback(
    (next: string | null) => void setQuery({ group: next }),
    [setQuery],
  );
  const chooseCell = useCallback(
    (next: number | null) => void setQuery({ cell: next }),
    [setQuery],
  );
  const chooseView = useCallback(
    (next: string) =>
      void setQuery({ view: next === "table" ? "table" : null }),
    [setQuery],
  );
  return {
    group,
    cell,
    view,
    filters,
    chooseGroup,
    chooseCell,
    chooseView,
  };
}

export type ForecastQuery = ReturnType<typeof useForecastQuery>;
// D8's address (D8 §1, §7): ?group= for the group, ?cell= for the chosen cell, ?view=table for the trend's table; defaults left out.
