"use client";

import { useEffect } from "react";
import * as z from "@/lib/zod";

import type { Count } from "@/lib/counts/count-schema";
import { type CountView, countViewOf } from "@/lib/counts/count-view";
import { type LiveEventType, useLiveEvent } from "@/lib/realtime";
import { useSessionScope } from "@/lib/session";
import {
  type ResourceStore,
  useScopedStore,
  useShallowStore,
} from "@/lib/store";

export interface CountSource {
  key: string;
  events: readonly LiveEventType[];
  create(workspaceId: string): ResourceStore<Count>;
}

const workspaceIdSchema = z.uuid();

function currentWorkspaceId(
  scope: ReturnType<typeof useSessionScope>,
): string | null {
  if (!scope || !("workspaceId" in scope)) return null;
  const parsed = workspaceIdSchema.safeParse(scope.workspaceId);
  return parsed.success ? parsed.data : null;
}

export function countStoreKey(
  source: CountSource,
  workspaceId: string | null,
): string {
  return `${source.key}:${workspaceId ?? "none"}`;
}

export function useCountStore(
  source: CountSource,
  workspaceId: string | null,
): ResourceStore<Count> {
  return useScopedStore(countStoreKey(source, workspaceId), () =>
    source.create(workspaceId ?? ""),
  );
}

export function useCount(source: CountSource, enabled: boolean): CountView {
  const workspaceId = currentWorkspaceId(useSessionScope());
  const store = useCountStore(source, workspaceId);
  const active = enabled && workspaceId !== null;
  useEffect(() => {
    if (active) void store.getState().load();
  }, [active, store]);
  useLiveEvent(source.events, () => {
    if (active) void store.getState().refresh();
  });
  const { status, count } = useShallowStore(store, (state) => ({
    status: state.resource.status,
    count: state.resource.data?.count ?? 0,
  }));
  if (enabled && workspaceId === null) return { kind: "error" };
  return countViewOf(status, count);
}
// Reads one count: the workspace comes from the session scope only, and without a valid ID nothing is fetched and the count is not loaded.
