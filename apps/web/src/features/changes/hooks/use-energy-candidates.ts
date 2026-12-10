"use client";

import { useEffect, useMemo, useState } from "react";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { EnergySort } from "../schemas/energy-schema";
import {
  createEnergyListStore,
  type EnergyList,
  energyListKey,
} from "../store/energy-store";

function useHeld(list: EnergyList | null): EnergyList | null {
  const [held, setHeld] = useState<EnergyList | null>(null);
  if (list && list !== held) setHeld(list);
  return list ?? held;
}

export function useEnergyCandidates(workspaceId: string, sort: EnergySort) {
  const store = useScopedStore(energyListKey(workspaceId, sort), () =>
    createEnergyListStore(workspaceId, sort),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  useLiveEvent(["approval.decided", "reset"], () => {
    void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  const list = useHeld(resource.data);
  const actions = useMemo(
    () => ({ refresh: () => void store.getState().refresh() }),
    [store],
  );
  return { resource, list, ...actions };
}
// D13's selector hook: the candidates by cell, held while a new sort loads, refreshed when a decision arrives.
