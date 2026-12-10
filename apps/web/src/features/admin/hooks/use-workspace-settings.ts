"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import {
  kpiSettingsSource,
  workspaceSettingsSource,
} from "../store/workspace-settings-store";

export function useWorkspaceSettings(workspaceId: string) {
  const settingsSource = workspaceSettingsSource(workspaceId);
  const kpisSource = kpiSettingsSource(workspaceId);
  const settings = useRead(settingsSource);
  const kpis = useRead(kpisSource);
  const settingsStore = useScopedStore(
    settingsSource.key,
    settingsSource.create,
  );
  const kpiStore = useScopedStore(kpisSource.key, kpisSource.create);
  return { settings, kpis, settingsStore, kpiStore };
}

export type WorkspaceSettingsReads = ReturnType<typeof useWorkspaceSettings>;
// J6's two reads (J6 §6): the settings and the KPI limits, each opened once per visit with its own Retry, and their stores.
