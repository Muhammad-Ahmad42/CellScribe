"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createWorkspaceListStore,
  createWorkspaceMoreStore,
  showMoreWorkspaces,
  workspaceListKey,
} from "../store/organisation-workspaces-store";

export function useOrganisationWorkspaces(organisationId: string) {
  const name = workspaceListKey(organisationId);
  const more = useScopedStore(`${name}:more`, createWorkspaceMoreStore);
  const list = useScopedStore(name, () =>
    createWorkspaceListStore(organisationId, more),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => showMoreWorkspaces(list, more, organisationId),
    }),
    [list, more, organisationId],
  );
  return { store: list, resource, more: moreState, ...actions };
}
// I1's workspaces through the organisation's registry: opened once per visit, with Retry and "Show more".
