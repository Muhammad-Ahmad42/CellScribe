"use client";

import { type ReactNode, useEffect, useState } from "react";

import {
  createStoreRegistry,
  StoreRegistryContext,
} from "@/lib/store/store-registry";

export interface StoreRegistryProviderProps {
  scope: string;
  children: ReactNode;
}

export function StoreRegistryProvider({
  scope,
  children,
}: StoreRegistryProviderProps) {
  const [registry, setRegistry] = useState(() => createStoreRegistry(scope));
  let current = registry;
  if (current.scope !== scope) {
    current = createStoreRegistry(scope);
    setRegistry(current);
  }
  useEffect(() => () => registry.dispose(), [registry]);
  return (
    <StoreRegistryContext value={current}>{children}</StoreRegistryContext>
  );
}
// Provides one store registry per scope ID; a new scope starts a new registry and resets the old one, so no data crosses scopes.
