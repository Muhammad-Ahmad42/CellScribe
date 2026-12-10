"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";

const QUERY = {
  list: parseAsString,
  change: parseAsString,
  from: parseAsStringLiteral(["approvals"] as const),
};

export function useRecipientListsQuery() {
  const [query, setQuery] = useQueryStates(QUERY);
  return {
    listId: query.list,
    changeId: query.change,
    fromApprovals: query.from === "approvals",
    open: (listId: string) =>
      void setQuery({ list: listId, change: null }, { history: "push" }),
    close: () =>
      void setQuery({ list: null, change: null }, { history: "push" }),
  };
}
// J11's address (J11 §1): ?list= and ?change= open the drawer, pushing an entry so Back closes it; ?from=approvals shows the way back.
