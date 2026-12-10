"use client";

import { createContext } from "react";
import type { StoreApi } from "zustand";

export interface StoreRegistry {
  readonly scope: string;
  obtain<S>(key: string, factory: () => StoreApi<S>): StoreApi<S>;
  keys(): string[];
  dispose(): void;
}

function resetStore(store: unknown) {
  const state: unknown = (store as StoreApi<unknown>).getState();
  if (typeof state !== "object" || state === null || !("reset" in state))
    return;
  if (typeof state.reset === "function") (state as { reset(): void }).reset();
}

export function createStoreRegistry(scope: string): StoreRegistry {
  const stores = new Map<string, unknown>();
  return {
    scope,
    obtain<S>(key: string, factory: () => StoreApi<S>) {
      const held = stores.get(key) as StoreApi<S> | undefined;
      if (held) return held;
      const made = factory();
      stores.set(key, made);
      return made;
    },
    keys: () => [...stores.keys()],
    dispose: () => stores.forEach(resetStore),
  };
}

export const StoreRegistryContext = createContext<StoreRegistry | null>(null);
// The store registry of one scope (06 §6.3): gets or creates each store by key, and resets them all when the scope ends.
