import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  KpiSetting,
  KpiSettingPage,
  KpiSettingUpdate,
  WorkspaceSettings,
  WorkspaceSettingsUpdate,
} from "../schemas/workspace-settings-schema";
import {
  type WorkspaceSettingsService,
  workspaceSettingsService,
} from "../services";

export type SettingsStore = ResourceStore<WorkspaceSettings>;
export type KpiSettingsStore = ResourceStore<KpiSettingPage>;

const EVENTS = ["reset"] as const;

export function workspaceSettingsSource(
  workspaceId: string,
  service: WorkspaceSettingsService = workspaceSettingsService,
): ReadSource<WorkspaceSettings> {
  return {
    key: `admin.workspace-settings:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<WorkspaceSettings>(
        async ({ signal }) => {
          const read = await service.getSettings(workspaceId, { signal });
          return { data: read.settings, version: read.version };
        },
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}

export function kpiSettingsSource(
  workspaceId: string,
  service: WorkspaceSettingsService = workspaceSettingsService,
): ReadSource<KpiSettingPage> {
  return {
    key: `admin.workspace-settings-kpis:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<KpiSettingPage>(
        async ({ signal }) => ({
          data: await service.listKpis(workspaceId, { signal }),
        }),
        {
          isEmpty: (page) => page.data.length === 0,
          invalidatedBy: service.subscribe,
        },
      ),
  };
}

export function saveSettings(
  store: SettingsStore,
  workspaceId: string,
  body: WorkspaceSettingsUpdate,
) {
  return store.getState().write(
    "save",
    async (options) => {
      const read = await workspaceSettingsService.updateSettings(
        workspaceId,
        body,
        options,
      );
      return { data: read.settings, version: read.version };
    },
    { body },
  );
}

function withRow(page: KpiSettingPage | null, row: KpiSetting): KpiSettingPage {
  if (!page) return { data: [row], next_cursor: null, withheld_actions: [] };
  const data = page.data.map((each) => (each.slot === row.slot ? row : each));
  return { ...page, data };
}

export function saveKpiSetting(
  store: KpiSettingsStore,
  workspaceId: string,
  row: KpiSetting,
  body: KpiSettingUpdate,
) {
  return store.getState().write(
    `kpi:${row.slot}`,
    async (options) => {
      const saved = await workspaceSettingsService.updateKpi(
        workspaceId,
        row.slot,
        body,
        options,
      );
      return { data: withRow(store.getState().resource.data, saved) };
    },
    { version: `"${row.version}"`, body },
  );
}
// J6's stores (J6 §6, §7): the settings with their ETag and the KPI page, read once per visit; the settings saved, then each changed KPI.
