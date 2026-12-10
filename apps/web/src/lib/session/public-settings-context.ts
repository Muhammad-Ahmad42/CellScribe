"use client";

import { createContext, useContext } from "react";
import { useStore } from "zustand";

import { NO_PUBLIC_SETTINGS, type PublicSettings } from "./public-settings";
import type { PublicSettingsStore } from "./public-settings-store";

export const PublicSettingsContext = createContext<PublicSettingsStore | null>(
  null,
);

function usePublicSettingsStore(): PublicSettingsStore {
  const store = useContext(PublicSettingsContext);
  if (!store) {
    throw new Error("usePublicSettings needs a PublicSettingsProvider above.");
  }
  return store;
}

export function usePublicSettings(): PublicSettings {
  const data = useStore(
    usePublicSettingsStore(),
    (state) => state.resource.data,
  );
  return data ?? NO_PUBLIC_SETTINGS;
}
// The public settings' context and selector hook: the loaded settings, or none set while they load or after a failure.
