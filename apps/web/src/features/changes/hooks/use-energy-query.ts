"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback } from "react";

import { ENERGY_SORTS } from "../schemas/energy-schema";

const ENERGY_QUERY = {
  candidate: parseAsString,
  sort: parseAsStringLiteral(ENERGY_SORTS),
};

export function useEnergyQuery() {
  const [query, setQuery] = useQueryStates(ENERGY_QUERY, {
    history: "replace",
  });
  const sort = query.sort ?? "cell";
  const choose = useCallback(
    (candidate: string) => void setQuery({ candidate }),
    [setQuery],
  );
  const flipSort = useCallback(
    () => void setQuery({ sort: sort === "cell" ? "-cell" : null }),
    [setQuery, sort],
  );
  return { candidate: query.candidate, sort, choose, flipSort };
}
// D13's address (D13 §4, §7): ?candidate= for the reviewed one, ?sort= left out for cell names in order.
