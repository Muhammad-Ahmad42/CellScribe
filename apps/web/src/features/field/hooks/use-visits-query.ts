"use client";

import { useQueryStates } from "nuqs";
import { useMemo } from "react";

import { filtersOf, STATE_VALUES, VISITS_QUERY } from "../lib/visits-query";
import { VISITS_PAGE_SIZE } from "../store/visits-store";

export function useVisitsQuery() {
  const [query, set] = useQueryStates(VISITS_QUERY, { history: "replace" });
  const { day, person, state, change } = query;
  const filters = useMemo(
    () => filtersOf({ day, person, state }, VISITS_PAGE_SIZE),
    [day, person, state],
  );
  const actions = useMemo(
    () => ({
      chooseDay: (next: string | null) => void set({ day: next }),
      choosePerson: (value: string) => void set({ person: value || null }),
      chooseState: (value: string) =>
        void set({
          state: STATE_VALUES.find((each) => each === value) ?? null,
        }),
      chooseChange: (next: string | null) => void set({ change: next }),
      clear: () => void set({ person: null, state: null }),
    }),
    [set],
  );
  const filtered = Boolean(person || state);
  const view = { day, person, state, change };
  return { view, filters, filtered, ...actions };
}

export type VisitsQueryView = ReturnType<typeof useVisitsQuery>;
// K13's filters read from and written to the address (K13 §1, §7): day, engineer, state and change, defaults left out.
