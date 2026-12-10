"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import {
  changesKpisSource,
  createCellSearchStore,
} from "../store/changes-register-store";

const PAUSE_MS = 250;

export function useChangesKpis(workspaceId: string) {
  return useRead(changesKpisSource(workspaceId));
}

export function useCellSearch(workspaceId: string) {
  const store = useScopedStore(
    `changes.cellSearch:${workspaceId}`,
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

export type CellSearch = ReturnType<typeof useCellSearch>;
// D9's choices for the form (D9 §6): the KPI catalogue read once a visit, and the cell search after a short pause in typing.
