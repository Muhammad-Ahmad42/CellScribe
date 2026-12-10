"use client";

import { parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import {
  CHANGES_VERDICTS,
  type ChangesFilters,
  type ChangesVerdict,
} from "../schemas/changes-schema";

const CHANGES_QUERY = { verdict: parseAsStringLiteral(CHANGES_VERDICTS) };

export function useChangesQuery() {
  const [query, setQuery] = useQueryStates(CHANGES_QUERY, {
    history: "replace",
  });
  const { verdict } = query;
  const filters = useMemo<ChangesFilters>(
    () => (verdict ? { verdict } : {}),
    [verdict],
  );
  const chooseVerdict = useCallback(
    (next: ChangesVerdict | null) => void setQuery({ verdict: next }),
    [setQuery],
  );
  return { verdict, filters, chooseVerdict };
}

export type ChangesQuery = ReturnType<typeof useChangesQuery>;
// D9's address (D9 §1, §7): ?verdict= for the verdict chips, left out for All.
