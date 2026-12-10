import { replyKindValues } from "@cellscribe/contracts";
import { parseAsArrayOf, parseAsStringLiteral } from "nuqs";

import type { SentFilters } from "../services/replies-service";
import { EMAILS_QUERY } from "./emails-query";

export const RELEASE_VALUES = ["on_its_own", "after_approval"] as const;

export const SENT_QUERY = {
  release: parseAsStringLiteral(RELEASE_VALUES),
  kind: parseAsArrayOf(parseAsStringLiteral(replyKindValues)),
  day: EMAILS_QUERY.day,
};

export const SENT_PAGE_SIZE = 50;

type SentKind = NonNullable<SentFilters["kind"]>[number];

export type SentQuery = {
  release: SentFilters["release"] | null;
  kind: SentFilters["kind"] | null;
  day: string | null;
};

export function toggledKinds(
  held: readonly SentKind[],
  value: string,
): SentKind[] | null {
  const chosen = replyKindValues.find((each) => each === value);
  if (!chosen) return null;
  const next = held.includes(chosen)
    ? held.filter((each) => each !== chosen)
    : [...held, chosen];
  return next;
}

export function exportFiltersOf({
  release,
  kind,
  day,
}: SentFilters): Omit<SentFilters, "cursor" | "limit"> {
  return { release, kind, day };
}

export function sentFiltersOf(query: SentQuery, limit: number): SentFilters {
  return {
    release: query.release ?? undefined,
    kind: query.kind?.length ? query.kind : undefined,
    day: query.day ?? undefined,
    limit,
  };
}
// F6's filters in the address (F6 §6): release, kind and day, defaults left out, and the service's filters.
