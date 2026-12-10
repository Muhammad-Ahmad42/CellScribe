"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import { JOB_STATE_VALUES, JOBS_QUERY, jobFilters } from "../lib/jobs-query";

export function useJobsQuery() {
  const [{ state }, setQuery] = useQueryStates(JOBS_QUERY, {
    history: "replace",
  });
  const filters = useMemo(() => jobFilters(state), [state]);
  const choose = useCallback(
    (value: string) => {
      const next = JOB_STATE_VALUES.find((each) => each === value) ?? null;
      void setQuery({ state: next });
    },
    [setQuery],
  );
  const clear = useCallback(() => void setQuery({ state: null }), [setQuery]);
  return { state, filters, choose, clear };
}
// F4's state filter read from and written to the address (F4 §6, §7): All leaves it out, and an unknown value reads as All.
