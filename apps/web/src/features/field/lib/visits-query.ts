import { createParser, parseAsString, parseAsStringLiteral } from "nuqs";

import type { VisitsFilters } from "../schemas/visits-filters";

export const STATE_VALUES = [
  "not_assigned",
  "assigned",
  "in_progress",
  "done",
] as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const parseAsDay = createParser({
  parse: (value) => (DAY.test(value) ? value : null),
  serialize: (value) => value,
});

export const VISITS_QUERY = {
  day: parseAsDay,
  person: parseAsString,
  state: parseAsStringLiteral(STATE_VALUES),
  change: parseAsString,
};

export type VisitsQuery = {
  day: string | null;
  person: string | null;
  state: (typeof STATE_VALUES)[number] | null;
};

export function filtersOf(query: VisitsQuery, limit: number): VisitsFilters {
  return {
    day: query.day ?? undefined,
    person: query.person ?? undefined,
    state: query.state ?? undefined,
    limit,
  };
}
// K13's address (K13 §1): the day, the engineer, the state and the change, as nuqs' parsers, and the service's filters they stand for.
