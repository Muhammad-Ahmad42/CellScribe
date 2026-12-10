"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { INVITATIONS_PAGE_SIZE } from "../lib/list-sizes";
import { createMoreStore, type MoreStore } from "../store/invitations-store";
import {
  type PagedStore,
  type PageRead,
  showMorePaged,
} from "../store/users-paging";
import {
  createOrganisationInvitationsStore,
  createPeopleStore,
  invitationsRead,
  organisationInvitationsStoreKey,
  peopleRead,
  peopleStoreKey,
} from "../store/users-store";

function usePaged<T>(
  name: string,
  make: (more: MoreStore) => PagedStore<T>,
  read: PageRead<T>,
  ready: boolean,
) {
  const more = useScopedStore(`${name}:more`, createMoreStore);
  const store = useScopedStore(name, () => make(more));
  useEffect(() => {
    if (ready) openStore(store);
  }, [ready, store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return {
    store,
    resource,
    more: useStore(more),
    retry: () => void store.getState().refresh(),
    showMore: () => showMorePaged(store, more, read),
    reload: async () => {
      more.setState({
        wanted: INVITATIONS_PAGE_SIZE,
        status: "idle",
        error: null,
      });
      await store.getState().refresh();
    },
  };
}

export function useUsersLists(organisationId: string | null) {
  const id = organisationId ?? "none";
  const ready = organisationId !== null;
  const people = usePaged(
    peopleStoreKey(id),
    (more) => createPeopleStore(id, more),
    peopleRead(id),
    ready,
  );
  const invitations = usePaged(
    organisationInvitationsStoreKey(id),
    (more) => createOrganisationInvitationsStore(id, more),
    invitationsRead(id),
    ready,
  );
  return { people, invitations };
}

export type UsersList<T> = ReturnType<typeof usePaged<T>>;
// Reads J3's two lists from the organisation's registry together, so both tab counts show; each fails, retries and pages alone.
