"use client";

import { useEffect } from "react";

import { openStore } from "@/lib/reads";
import { useSessionScope } from "@/lib/session";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { createRolesStore, rolesStoreKey } from "../store/roles-store";

export function useRoleTable() {
  const scope = useSessionScope();
  const organisationId =
    scope && "organisationId" in scope ? scope.organisationId : null;
  const store = useScopedStore(rolesStoreKey(organisationId ?? "none"), () =>
    createRolesStore(organisationId ?? ""),
  );
  useEffect(() => {
    if (organisationId) openStore(store);
  }, [organisationId, store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return {
    organisationId,
    resource,
    retry: () => void store.getState().refresh(),
  };
}
// Reads the scope's organisation role table for J4: opened once per visit, with a Retry that reads it again.
