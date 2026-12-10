"use client";

import { useQueryStates } from "nuqs";
import { useCallback } from "react";

import { QUARANTINE_QUERY } from "../lib/quarantine-query";

export function useQuarantineQuery() {
  const [{ email }, setQuery] = useQueryStates(QUARANTINE_QUERY, {
    history: "push",
  });
  const select = useCallback(
    (id: string) => void setQuery({ email: id }),
    [setQuery],
  );
  const close = useCallback(() => void setQuery({ email: null }), [setQuery]);
  return { email, select, close };
}
// F7's selected email read from and written to the address (F7 §7): a selection pushes a history entry, so Back closes the panel.
