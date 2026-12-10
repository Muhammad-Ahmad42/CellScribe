"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import {
  changesSource,
  createCellSearchStore,
  peopleSource,
  plansSource,
  pointsSource,
} from "../store/visits-choices-store";

const PAUSE_MS = 250;
const NO_CHANGE = "none";

export function useFieldPeople(workspaceId: string, enabled = true) {
  return useRead(peopleSource(workspaceId), enabled);
}

export function useVisitFormChoices(workspaceId: string, enabled: boolean) {
  return {
    plans: useRead(plansSource(workspaceId), enabled),
    changes: useRead(changesSource(workspaceId), enabled),
  };
}

export function useTestPoints(
  workspaceId: string,
  changeId: string | null,
  cells: readonly number[],
) {
  const source = pointsSource(workspaceId, changeId ?? NO_CHANGE, cells);
  return useRead(source, Boolean(changeId) && cells.length > 0);
}

export function useVisitCellSearch(workspaceId: string) {
  const store = useScopedStore(
    `field.visits.cells:${workspaceId}`,
    createCellSearchStore,
  );
  const state = useStore(store);
  const [typed, setTyped] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      void store.getState().search(workspaceId, typed);
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [store, workspaceId, typed]);
  const actions = useMemo(
    () => ({
      type: setTyped,
      retry: () => void store.getState().search(workspaceId, typed),
      clear: () => {
        setTyped("");
        store.getState().clear();
      },
    }),
    [store, workspaceId, typed],
  );
  const settled = state.query === typed;
  const status = typed.trim() && !settled ? "searching" : state.status;
  return { typed, status, matches: state.matches, ...actions };
}

export type VisitCellSearch = ReturnType<typeof useVisitCellSearch>;
// K13's plan form choices (K13 §6): plans and changes read once a visit, the points near the chosen cells, and the cell search.
