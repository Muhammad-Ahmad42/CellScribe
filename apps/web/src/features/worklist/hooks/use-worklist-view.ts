"use client";

import { useEffect, useState } from "react";
import { useStore } from "zustand";

import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore } from "@/lib/store";

import type { WorklistPage, WorklistQuery } from "../lib/worklist-page-types";
import {
  createWorklistStore,
  watchWorklistChanges,
  worklistKey,
} from "../store/worklist-page-store";
import { createWorklistView } from "../store/worklist-view-store";
import { useWorklistResource } from "./use-worklist-resource";

const EVENTS = ["reset"] as const;
const CHANGES = ["issue.created", "job.progress"] as const;

function useHeld(page: WorklistPage | null): WorklistPage | null {
  const [held, setHeld] = useState(page);
  if (page && held !== page) setHeld(page);
  return page ?? held;
}

function useChanged() {
  const [changed, setChanged] = useState(false);
  useLiveEvent(CHANGES, () => setChanged(true));
  useEffect(() => watchWorklistChanges(() => setChanged(true)), []);
  return { changed, settle: () => setChanged(false) };
}

export function useWorklistView(
  workspaceId: string,
  query: WorklistQuery,
  allowed: boolean,
) {
  const read = useWorklistResource(
    worklistKey(query),
    () => createWorklistStore(workspaceId, query),
    EVENTS,
    allowed,
  );
  const view = useScopedStore("worklist.view", createWorklistView);
  const density = useStore(view, (state) => state.density);
  const setDensity = useStore(view, (state) => state.setDensity);
  const page = useHeld(read.resource.data);
  const changed = useChanged();
  return {
    read,
    page,
    density,
    setDensity,
    changed: changed.changed,
    showLatest: () => {
      changed.settle();
      read.retry();
    },
  };
}

export type WorklistView = ReturnType<typeof useWorklistView>;
// D2's read (D2 §6, §8): the page for its query, held across a change, the row height, and the "changed" mark live events set.
