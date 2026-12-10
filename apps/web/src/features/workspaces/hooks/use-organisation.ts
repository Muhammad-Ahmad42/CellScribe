"use client";

import { useEffect } from "react";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createOrganisationStore,
  organisationStoreKey,
} from "../store/organisation-store";

export function useOrganisation(organisationId: string) {
  const store = useScopedStore(organisationStoreKey(organisationId), () =>
    createOrganisationStore(organisationId),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return { store, resource, retry: () => void store.getState().load() };
}
// Reads the organisation for B1 to B3, opened once per page visit; Retry asks again after a failed read.
