"use client";

import { useQueryStates } from "nuqs";
import { useMemo } from "react";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { ACTION_LIBRARY_QUERY } from "../lib/action-library-query";
import { actionLibrarySource } from "../store/action-library-store";

export function useActionLibraryQuery() {
  const [query, setQuery] = useQueryStates(ACTION_LIBRARY_QUERY, {
    history: "replace",
  });
  return {
    family: query.family,
    retired: query.retired === "1",
    fromSetup: query.from === "setup",
    chooseFamily: (family: string | null) => void setQuery({ family }),
    showRetired: (on: boolean) => void setQuery({ retired: on ? "1" : null }),
  };
}

export function useActionLibrary(workspaceId: string, retired: boolean) {
  const source = useMemo(
    () => actionLibrarySource(workspaceId, retired),
    [workspaceId, retired],
  );
  const view = useRead(source);
  const store = useScopedStore(source.key, source.create);
  return { ...view, store };
}
// J13's read (J13 §6, §7): the filters from the address, and the cause list with the library, retired actions only when asked.
