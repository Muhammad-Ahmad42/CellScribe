"use client";

import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";

import { DEFAULT_SORT, SORTS } from "../lib/team-workload-sorts";
import type { WorkloadSort } from "../schemas/team-workload-schema";

const SORT = parseAsStringLiteral(SORTS);

type Sort = NonNullable<WorkloadSort>;

export function useWorkloadSort(): [Sort, (sort: Sort) => void] {
  const [sort, set] = useQueryState("sort", SORT);
  return [
    sort ?? DEFAULT_SORT,
    (next) =>
      void set(next === DEFAULT_SORT ? null : next, { history: "replace" }),
  ];
}

export function useWorkloadPerson(): [
  string | null,
  (id: string | null) => void,
] {
  const [person, set] = useQueryState("person", parseAsString);
  return [person, (id) => void set(id, { history: "replace" })];
}
// H2's address (H2 §7): ?sort= one sorted column, left out for the longest wait, and ?person= the open queue.
