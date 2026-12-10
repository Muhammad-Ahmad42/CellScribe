import { useContext } from "react";
import { type StoreApi, useStore } from "zustand";
import { useShallow } from "zustand/shallow";

import { StoreRegistryContext } from "@/lib/store/store-registry";

export function useScopedStore<S>(
  key: string,
  factory: () => StoreApi<S>,
): StoreApi<S> {
  const registry = useContext(StoreRegistryContext);
  if (!registry) {
    throw new Error("useScopedStore needs a StoreRegistryProvider above it.");
  }
  return registry.obtain(key, factory);
}

export function useScopeId(): string | null {
  return useContext(StoreRegistryContext)?.scope ?? null;
}

export function useShallowStore<S, U>(
  store: StoreApi<S>,
  selector: (state: S) => U,
): U {
  return useStore(store, useShallow(selector));
}
// Hooks over the registry: get or create a scoped store by key, read the scope ID, and select a narrow slice compared shallowly.
