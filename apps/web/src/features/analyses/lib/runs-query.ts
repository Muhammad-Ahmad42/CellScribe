import { runTriggerValues } from "@cellscribe/contracts";
import { createParser, parseAsArrayOf, parseAsStringLiteral } from "nuqs";

import type { RunTrigger } from "../schemas/run-parts-schema";
import type { RunFilters, RunStateFilter } from "../services/runs-service";

export const STATE_VALUES = ["running", "done", "failed"] as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const parseAsDay = createParser({
  parse: (value) => (DAY.test(value) ? value : null),
  serialize: (value) => value,
});

export const RUNS_QUERY = {
  state: parseAsStringLiteral(STATE_VALUES),
  trigger: parseAsArrayOf(parseAsStringLiteral(runTriggerValues)),
  day: parseAsDay,
};

export type RunsQuery = {
  state: RunStateFilter | null;
  trigger: RunFilters["trigger"] | null;
  day: string | null;
};

export function toggledTriggers(
  held: RunsQuery["trigger"],
  value: RunTrigger,
): RunTrigger[] | null {
  const now = held ?? [];
  const next = now.includes(value)
    ? now.filter((each) => each !== value)
    : [...now, value];
  return next.length > 0 ? next : null;
}

export function filtersOf(query: RunsQuery, limit: number): RunFilters {
  const trigger = query.trigger?.length ? query.trigger : undefined;
  return {
    state: query.state ?? undefined,
    trigger,
    day: query.day ?? undefined,
    limit,
  };
}
// E1's filters in the address (E1 §6): state, trigger and day with nuqs' parsers, and the service's filters they stand for.
