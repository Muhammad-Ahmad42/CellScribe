"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback } from "react";

const FILE_FORMATS_QUERY = {
  source: parseAsString,
  show: parseAsStringLiteral(["unmapped"] as const),
  from: parseAsStringLiteral(["setup"] as const),
};

export function useFileFormatsQuery() {
  const [query, setQuery] = useQueryStates(FILE_FORMATS_QUERY, {
    history: "replace",
  });
  const chooseSource = useCallback(
    (source: string) => void setQuery({ source }),
    [setQuery],
  );
  const chooseShow = useCallback(
    (value: string) =>
      void setQuery({ show: value === "unmapped" ? "unmapped" : null }),
    [setQuery],
  );
  return {
    source: query.source,
    unmappedOnly: query.show === "unmapped",
    fromSetup: query.from === "setup",
    chooseSource,
    chooseShow,
  };
}
// J8's address (J8 §1): the source shown, "Not mapped" only, and the way back to setup, each replacing the history entry.
