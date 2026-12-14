"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createHeldListStore,
  createMoreStore,
  heldListKey,
  showMoreHeld,
} from "../store/quarantine-store";

export function useQuarantine(workspaceId: string) {
  const name = heldListKey(workspaceId);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createHeldListStore(workspaceId, more),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  const refresh = useCallback(() => void list.getState().refresh(), [list]);
  useLiveEvent(["quarantine.changed", "reset"], refresh);
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const showMore = useCallback(
    () => void showMoreHeld(list, more, workspaceId),
    [list, more, workspaceId],
  );
  return useMemo(
    () => ({ list, resource, more: moreState, refresh, showMore }),
    [list, resource, moreState, refresh, showMore],
  );
}
// F7's read of the held emails: opened once, read again on a reset or a write, with "Show more held emails".
