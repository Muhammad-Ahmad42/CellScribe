"use client";

import { useCallback } from "react";

import { type CountSource, useCountStore } from "@/lib/counts";
import { useSessionScope } from "@/lib/session";
import * as z from "@/lib/zod";

const workspaceIdSchema = z.uuid();

function workspaceIdIn(scope: ReturnType<typeof useSessionScope>) {
  if (!scope || !("workspaceId" in scope)) return null;
  const parsed = workspaceIdSchema.safeParse(scope.workspaceId);
  return parsed.success ? parsed.data : null;
}

export function useCountRetry(source: CountSource): () => void {
  const workspaceId = workspaceIdIn(useSessionScope());
  const store = useCountStore(source, workspaceId);
  return useCallback(() => {
    if (workspaceId) void store.getState().refresh();
  }, [store, workspaceId]);
}
// Fetches a count again in the scope's workspace, reaching the same registry store as lib/counts' useCount.
