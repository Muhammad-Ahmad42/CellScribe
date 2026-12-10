"use client";

import { type ReactNode, useEffect, useState } from "react";

import { PublicSettingsContext } from "./public-settings-context";
import { createPublicSettingsStore } from "./public-settings-store";
import { type PublicSettingsService, publicSettingsService } from "./services";

export interface PublicSettingsProviderProps {
  children: ReactNode;
  service?: PublicSettingsService;
}

export function PublicSettingsProvider({
  children,
  service = publicSettingsService,
}: PublicSettingsProviderProps) {
  const [store] = useState(() => createPublicSettingsStore(service));
  useEffect(() => {
    void store.getState().load();
  }, [store]);
  return (
    <PublicSettingsContext value={store}>{children}</PublicSettingsContext>
  );
}
// The root public settings provider (06 Q24): makes one store per page tree and loads the deployment's public settings once.
