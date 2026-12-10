"use client";

import { useEffect } from "react";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createOptionsStore,
  optionsStoreKey,
} from "../store/invite-people-store";

export function useInviteOptions(organisationId: string) {
  const store = useScopedStore(optionsStoreKey(organisationId), () =>
    createOptionsStore(organisationId),
  );
  useEffect(() => openStore(store), [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return {
    options: resource.data,
    loading: resource.status === "idle" || resource.status === "loading",
    error: resource.status === "error" ? resource.error : null,
    retry: () => void store.getState().refresh(),
  };
}
// Reads the workspaces and roles O12 offers (O12 §6), once per opening, held for the next one.
