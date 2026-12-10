import { onMockControlsChanged, runMock } from "@/lib/mock";

import { kpiCatalogueFixtures } from "../mocks/workspace-settings.fixtures";
import {
  ADMIN_SOURCE,
  mockKpis,
  mockSettings,
  saveMockKpi,
  saveMockSettings,
} from "../mocks/workspace-settings-mock-state";
import type { WorkspaceSettingsService } from "./workspace-settings-service";

export { resetWorkspaceSettingsMock } from "../mocks/workspace-settings-mock-state";

export const workspaceSettingsService: WorkspaceSettingsService = {
  getSettings: (workspaceId) =>
    runMock(ADMIN_SOURCE, () => mockSettings(workspaceId)),
  updateSettings: (workspaceId, body, { idempotencyKey, ifMatch }) =>
    runMock(ADMIN_SOURCE, () =>
      saveMockSettings(workspaceId, body, idempotencyKey, ifMatch),
    ),
  listKpis: (workspaceId) =>
    runMock(ADMIN_SOURCE, () => mockKpis(workspaceId), {
      empty: kpiCatalogueFixtures.empty,
    }),
  updateKpi: (workspaceId, slot, body, { idempotencyKey, ifMatch }) =>
    runMock(ADMIN_SOURCE, () =>
      saveMockKpi(workspaceId, slot, body, idempotencyKey, ifMatch),
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock workspace settings service: J6's reads and writes under the admin scenario, the KPI page empty under the empty one.
