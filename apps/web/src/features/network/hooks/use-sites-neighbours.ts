"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import {
  createSitesNeighboursStore,
  sitesNeighboursKey,
} from "../store/sites-neighbours-store";

export function useSitesNeighbours(workspaceId: string, cellId: number) {
  const store = useScopedStore(sitesNeighboursKey(workspaceId, cellId), () =>
    createSitesNeighboursStore(workspaceId, cellId),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  const resource = useStore(store, (state) => state.resource);
  return { resource, retry: () => void store.getState().refresh() };
}
// One cell's neighbours for J9's editor (J9 §4.7, §8): read as the editor opens, with its own failure and Retry.
