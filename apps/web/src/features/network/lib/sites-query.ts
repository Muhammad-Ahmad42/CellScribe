import { createParser } from "nuqs";

import { type CellFilters, type Rat, RATS } from "../schemas/sites-schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEARCH_LIMIT = 100;

const parseAsRat = createParser<Rat>({
  parse: (value) => RATS.find((rat) => rat === value) ?? null,
  serialize: (value) => value,
});

const parseAsGroup = createParser({
  parse: (value) => (UUID.test(value) ? value : null),
  serialize: (value) => value,
});

const parseAsCell = createParser<number>({
  parse: (value) => (/^\d{1,12}$/.test(value) ? Number(value) : null),
  serialize: (value) => String(value),
});

const parseAsSearch = createParser({
  parse: (value) => {
    const kept = value.trim().slice(0, SEARCH_LIMIT);
    return kept ? kept : null;
  },
  serialize: (value) => value,
});

export const SITES_QUERY = {
  q: parseAsSearch,
  rat: parseAsRat,
  region: parseAsGroup,
  cluster: parseAsGroup,
};

export const SITES_CELL_QUERY = { cell: parseAsCell };

export type SitesQuery = {
  q: string | null;
  rat: Rat | null;
  region: string | null;
  cluster: string | null;
};

export function sitesFiltersOf(query: SitesQuery, limit: number): CellFilters {
  return {
    q: query.q ?? undefined,
    rat: query.rat ?? undefined,
    region: query.region ?? undefined,
    cluster: query.cluster ?? undefined,
    limit,
  };
}
// J9's address (J9 §1): the search, technology, region and cluster checked, an unknown value left out, and ?cell= for the editor.
