"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import {
  filtersOf,
  REPORTS_QUERY,
  STATE_VALUES,
  toggledKinds,
} from "../lib/reports-query";
import type { ReportKind } from "../schemas/report-schema";
import { REPORTS_PAGE_SIZE } from "../store/reports-list-store";

export function useReportsQuery() {
  const [query, setQuery] = useQueryStates(REPORTS_QUERY, {
    history: "replace",
  });
  const { state, kind, day } = query;
  const filters = useMemo(
    () => filtersOf({ state, kind, day }, REPORTS_PAGE_SIZE),
    [state, kind, day],
  );
  const chooseState = useCallback(
    (value: string) => {
      const next = STATE_VALUES.find((each) => each === value) ?? null;
      void setQuery({ state: next });
    },
    [setQuery],
  );
  const toggleKind = useCallback(
    (value: ReportKind) => void setQuery({ kind: toggledKinds(kind, value) }),
    [setQuery, kind],
  );
  const chooseDay = useCallback(
    (next: string | null) => void setQuery({ day: next }),
    [setQuery],
  );
  const clear = useCallback(
    () => void setQuery({ state: null, kind: null, day: null }),
    [setQuery],
  );
  const view = { state, kind: kind ?? [], day };
  const filtered = Boolean(state || view.kind.length || day);
  return {
    view,
    filters,
    filtered,
    ...{ chooseState, toggleKind, chooseDay, clear },
  };
}
// G1's filters read from and written to the address (G1 §6, §7): state, kind and day, defaults left out, and the service's filters.
