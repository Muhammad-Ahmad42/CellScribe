import type { WriteOptions } from "@/lib/store";

import type {
  KpiSetting,
  KpiSettingPage,
  KpiSettingUpdate,
  WorkspaceSettings,
  WorkspaceSettingsUpdate,
} from "../schemas/workspace-settings-schema";

export interface WorkspaceSettingsRead {
  settings: WorkspaceSettings;
  version: string | null;
}

type ReadOptions = { signal?: AbortSignal };

export interface WorkspaceSettingsService {
  getSettings(
    workspaceId: string,
    options?: ReadOptions,
  ): Promise<WorkspaceSettingsRead>;
  updateSettings(
    workspaceId: string,
    body: WorkspaceSettingsUpdate,
    options: WriteOptions,
  ): Promise<WorkspaceSettingsRead>;
  listKpis(workspaceId: string, options?: ReadOptions): Promise<KpiSettingPage>;
  updateKpi(
    workspaceId: string,
    slot: number,
    body: KpiSettingUpdate,
    options: WriteOptions,
  ): Promise<KpiSetting>;
  subscribe?(listener: () => void): () => void;
}
// The workspace settings service (J6 §6, §7): the settings with their ETag and their PATCH, the KPI limits and one PATCH per KPI.
