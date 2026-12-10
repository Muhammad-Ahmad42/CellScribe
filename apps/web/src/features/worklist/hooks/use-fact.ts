"use client";

import { createFactStore } from "../store/fact-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useFact(workspaceId: string, factId: string) {
  const { resource, retry } = useWorklistResource(
    `worklist.fact:${workspaceId}:${factId}`,
    () => createFactStore(workspaceId, factId),
    ["reset"],
  );
  return { resource, retry };
}
// O5's fact read (O5 §6): its own store per fact ID, read once; a fact is fixed in time and has no live event.
