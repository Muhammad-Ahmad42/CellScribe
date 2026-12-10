"use client";

import { useMemo } from "react";

import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createUploadsStore,
  UPLOADS_KEY,
  type UploadsStore,
} from "../store/uploads-store";
import type { UploadsActions, UploadsData } from "../store/uploads-state";

export function useUploadsStore(workspaceId: string): UploadsStore {
  return useScopedStore(UPLOADS_KEY, () => createUploadsStore(workspaceId));
}

const actionsOf = (store: UploadsStore): UploadsActions => store.getState();

export function useUploads(
  workspaceId: string,
): UploadsData & { actions: UploadsActions } {
  const store = useUploadsStore(workspaceId);
  const data = useShallowStore(store, (state) => ({
    rows: state.rows,
    visible: state.visible,
    choice: state.choice,
    notices: state.notices,
    denied: state.denied,
  }));
  const actions = useMemo(() => actionsOf(store), [store]);
  return { ...data, actions };
}
// The one uploads store of the workspace for E3, O11 and E4's Replace: its rows, O11's place, the notices and its stable actions.
