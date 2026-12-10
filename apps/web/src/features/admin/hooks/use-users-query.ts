"use client";

import { useQueryStates } from "nuqs";
import { useCallback } from "react";

import { tabOf, USERS_QUERY, type UsersTab } from "../lib/users-query";

export function useUsersQuery() {
  const [query, setQuery] = useQueryStates(USERS_QUERY, {
    history: "replace",
  });
  const tab: UsersTab = tabOf(query.tab);
  const chooseTab = useCallback(
    (value: string) =>
      void setQuery({
        tab: tabOf(value) === "invitations" ? "invitations" : null,
      }),
    [setQuery],
  );
  return { tab, chooseTab };
}
// J3's tab read from and written to the address (J3 §7), replacing the history entry as E7 does.
