"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import type { RunTrigger } from "../schemas/run-parts-schema";
import { RUNS_PAGE_SIZE } from "../store/runs-store";
import {
  filtersOf,
  RUNS_QUERY,
  STATE_VALUES,
  toggledTriggers,
} from "../lib/runs-query";

export function useRunsQuery() {
  const [query, setQuery] = useQueryStates(RUNS_QUERY, { history: "replace" });
  const { state, trigger, day } = query;
  const filters = useMemo(
    () => filtersOf({ state, trigger, day }, RUNS_PAGE_SIZE),
    [state, trigger, day],
  );
  const chooseState = useCallback(
    (value: string) => {
      const next = STATE_VALUES.find((each) => each === value) ?? null;
      void setQuery({ state: next });
    },
    [setQuery],
  );
  const toggleTrigger = useCallback(
    (value: RunTrigger) =>
      void setQuery({ trigger: toggledTriggers(trigger, value) }),
    [setQuery, trigger],
  );
  const chooseDay = useCallback(
    (next: string | null) => void setQuery({ day: next }),
    [setQuery],
  );
  const clear = useCallback(
    () => void setQuery({ state: null, trigger: null, day: null }),
    [setQuery],
  );
  const view = { state, trigger: trigger ?? [], day };
  const filtered = Boolean(state || view.trigger.length || day);
  return {
    view,
    filters,
    filtered,
    ...{ chooseState, toggleTrigger, chooseDay, clear },
  };
}
// E1's filters read from and written to the address (E1 §6, §7): state, trigger and day, defaults left out, and the service's filters.
