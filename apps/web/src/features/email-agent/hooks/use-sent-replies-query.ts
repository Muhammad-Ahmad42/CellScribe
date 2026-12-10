"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import {
  RELEASE_VALUES,
  SENT_PAGE_SIZE,
  SENT_QUERY,
  sentFiltersOf,
  toggledKinds,
} from "../lib/sent-replies-query";

export function useSentRepliesQuery() {
  const [query, setQuery] = useQueryStates(SENT_QUERY, { history: "replace" });
  const { release, kind, day } = query;
  const filters = useMemo(
    () => sentFiltersOf({ release, kind, day }, SENT_PAGE_SIZE),
    [release, kind, day],
  );
  const chooseRelease = useCallback(
    (value: string) =>
      void setQuery({
        release: RELEASE_VALUES.find((each) => each === value) ?? null,
      }),
    [setQuery],
  );
  const toggleKind = useCallback(
    (value: string) => {
      const next = toggledKinds(kind ?? [], value);
      if (next) void setQuery({ kind: next.length ? next : null });
    },
    [setQuery, kind],
  );
  const chooseDay = useCallback(
    (next: string | null) => void setQuery({ day: next }),
    [setQuery],
  );
  const clear = useCallback(
    () => void setQuery({ release: null, kind: null, day: null }),
    [setQuery],
  );
  return {
    view: { release, kind: kind ?? [], day },
    filters,
    filtered: Boolean(release || kind?.length || day),
    ...{ chooseRelease, toggleKind, chooseDay, clear },
  };
}
// F6's filters read from and written to the address (F6 §6, §7): release, kind and day, and the service's filters.
