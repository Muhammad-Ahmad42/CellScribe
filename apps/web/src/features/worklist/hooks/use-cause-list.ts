"use client";

import { createCausesStore } from "../store/fact-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useCauseList(workspaceId: string, enabled: boolean) {
  const { resource, retry } = useWorklistResource(
    `worklist.causes:${workspaceId}`,
    () => createCausesStore(workspaceId),
    ["reset"],
    enabled,
  );
  return { resource, retry };
}
// O8's cause list (O8 §6): read when the reject form opens, retried on its own.
