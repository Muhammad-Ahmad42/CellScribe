"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { showMoreMemberships } from "../store/memberships-actions";
import {
  createMembershipListStore,
  createMembershipMoreStore,
  membershipsStoreKey,
} from "../store/memberships-store";

export function useMemberships(
  organisationId: string,
  workspace: string | null,
) {
  const name = membershipsStoreKey(organisationId, workspace);
  const more = useScopedStore(`${name}:more`, createMembershipMoreStore);
  const store = useScopedStore(name, () =>
    createMembershipListStore(organisationId, workspace, more),
  );
  useEffect(() => openStore(store), [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return {
    store,
    resource,
    more: useStore(more),
    retry: () => void store.getState().refresh(),
    showMore: () => showMoreMemberships(store, more),
  };
}

export type MembershipsRead = ReturnType<typeof useMemberships>;
// Reads the organisation's memberships for the filter in the address: the pages read so far, "Show more", and Retry.
