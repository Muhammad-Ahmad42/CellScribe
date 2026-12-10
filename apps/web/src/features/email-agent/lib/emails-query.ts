import { emailStateValues, emailTypeValues } from "@cellscribe/contracts";
import { createParser, parseAsStringLiteral } from "nuqs";

import type { EmailFilters } from "../services/emails-service";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const parseAsDay = createParser({
  parse: (value) => (DAY.test(value) ? value : null),
  serialize: (value) => value,
});

export const EMAILS_QUERY = {
  type: parseAsStringLiteral(emailTypeValues),
  state: parseAsStringLiteral(emailStateValues),
  day: parseAsDay,
};

export type EmailsQuery = {
  type: EmailFilters["type"] | null;
  state: EmailFilters["state"] | null;
  day: string | null;
};

export function filtersOf(query: EmailsQuery, limit: number): EmailFilters {
  return {
    type: query.type ?? undefined,
    state: query.state ?? undefined,
    day: query.day ?? undefined,
    limit,
  };
}
// F2's filters in the address (F2 §6): type, state and day with nuqs' parsers, defaults left out, and the service's filters they stand for.
