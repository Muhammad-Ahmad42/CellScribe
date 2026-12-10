"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import { emailStateValues, emailTypeValues } from "@cellscribe/contracts";

import { EMAILS_QUERY, filtersOf } from "../lib/emails-query";
import { EMAILS_PAGE_SIZE } from "../store/emails-store";

export function useEmailsQuery() {
  const [query, setQuery] = useQueryStates(EMAILS_QUERY, {
    history: "replace",
  });
  const { type, state, day } = query;
  const filters = useMemo(
    () => filtersOf({ type, state, day }, EMAILS_PAGE_SIZE),
    [type, state, day],
  );
  const chooseType = useCallback(
    (value: string) =>
      void setQuery({
        type: emailTypeValues.find((each) => each === value) ?? null,
      }),
    [setQuery],
  );
  const chooseState = useCallback(
    (value: string) =>
      void setQuery({
        state: emailStateValues.find((each) => each === value) ?? null,
      }),
    [setQuery],
  );
  const chooseDay = useCallback(
    (next: string | null) => void setQuery({ day: next }),
    [setQuery],
  );
  const clear = useCallback(
    () => void setQuery({ type: null, state: null, day: null }),
    [setQuery],
  );
  return {
    view: { type, state, day },
    filters,
    filtered: Boolean(type || state || day),
    ...{ chooseType, chooseState, chooseDay, clear },
  };
}
// F2's filters read from and written to the address (F2 §6, §7): type, state and day, defaults left out, and the service's filters.
