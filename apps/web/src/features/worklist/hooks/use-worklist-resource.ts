"use client";

import type { LiveEventType } from "@/lib/realtime";
import { useRead } from "@/lib/reads";
import { type ResourceStore, useScopedStore } from "@/lib/store";

export function useWorklistResource<T>(
  key: string,
  create: () => ResourceStore<T>,
  events: readonly LiveEventType[],
  enabled = true,
) {
  const store = useScopedStore(key, create);
  const { resource, retry } = useRead({ key, events, create }, enabled);
  return { resource, store, retry };
}
// One worklist card's read (P155) with its store: opened once per page visit, refreshed on its live events, retried on its own.
