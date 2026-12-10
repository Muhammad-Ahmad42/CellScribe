import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { MOCK_WORKSPACES } from "@/lib/session/mocks/mock-directory";
import {
  resetMockWorkspaceSettings,
  setMockWorkspaceSettings,
} from "@/lib/session/mocks/mock-workspace-settings";

import type {
  KpiSetting,
  KpiSettingPage,
  KpiSettingUpdate,
  WorkspaceSettings,
  WorkspaceSettingsUpdate,
} from "../schemas/workspace-settings-schema";
import type { WorkspaceSettingsRead } from "../services/workspace-settings-service";
import {
  kpiAccess,
  refusedField,
  settingsAccess,
} from "./workspace-settings-access";
import {
  kpiCatalogueFixtures,
  workspaceSettingsFixtures,
} from "./workspace-settings.fixtures";
import type { WorkspaceSettingsVariant } from "./workspace-settings-variants";

export const ADMIN_SOURCE = "admin";

const settingsHeld = new Map<string, WorkspaceSettings>();
const kpisHeld = new Map<string, KpiSetting[]>();
const settingsKeys = createMockIdempotency<WorkspaceSettingsRead>();
const kpiKeys = createMockIdempotency<KpiSetting>();
let conflicted = false;

const variant = () =>
  variantFor(ADMIN_SOURCE) as WorkspaceSettingsVariant | null;
const etag = (version: number) => `"${version}"`;

const SAVE_FAILURES = {
  workspaceSettingsSaveFails: problemFixtures.unavailable,
  workspaceSettingsSaveTimeout: problemFixtures.timeout,
  workspaceSettingsRateLimited: problemFixtures.rateLimited,
} as const;

function stored(workspaceId: string): WorkspaceSettings {
  const held = settingsHeld.get(workspaceId);
  if (held) return held;
  const known = MOCK_WORKSPACES.find(({ id }) => id === workspaceId);
  const { northRegion } = workspaceSettingsFixtures;
  return {
    ...northRegion,
    id: workspaceId,
    name: known?.name ?? northRegion.name,
  };
}

function storedKpis(workspaceId: string): KpiSetting[] {
  return (
    kpisHeld.get(workspaceId) ??
    structuredClone(kpiCatalogueFixtures.exportKpis.data)
  );
}

export function mockSettings(workspaceId: string): WorkspaceSettingsRead {
  const settings = { ...stored(workspaceId), ...settingsAccess(workspaceId) };
  return { settings, version: etag(settings.version) };
}

export function mockKpis(workspaceId: string): KpiSettingPage {
  if (variant() === "workspaceSettingsKpisFail") {
    throw structuredClone(problemFixtures.unavailable);
  }
  return {
    data: storedKpis(workspaceId),
    next_cursor: null,
    withheld_actions: kpiAccess(workspaceId),
  };
}

function forcedSaveFailure(kpis: boolean) {
  const chosen = variant() ?? "";
  if (kpis && chosen === "workspaceSettingsKpiSaveFails") {
    throw structuredClone(problemFixtures.unavailable);
  }
  if (chosen === "workspaceSettingsSaveForbidden")
    throw structuredClone(problemFixtures.forbidden);
  const failure = SAVE_FAILURES[chosen as keyof typeof SAVE_FAILURES];
  if (failure) throw structuredClone(failure);
}

function conflictOnce(workspaceId: string, current: WorkspaceSettings) {
  if (variant() !== "workspaceSettingsConflict" || conflicted) return;
  conflicted = true;
  const changed = {
    operator_name: "Sample Telecom Group",
    version: current.version + 1,
  };
  settingsHeld.set(workspaceId, { ...current, ...changed });
  throw structuredClone(workspaceSettingsFixtures.contentChanged);
}

function refuse(workspaceId: string, body: WorkspaceSettingsUpdate) {
  const field = refusedField(workspaceId, Object.keys(body));
  if (!field) return;
  const reason = "You can't change this field.";
  throw appError("permission", {
    ...problemFixtures.forbidden,
    fields: { [field]: [reason] },
  });
}

export function saveMockSettings(
  workspaceId: string,
  body: WorkspaceSettingsUpdate,
  key: string,
  ifMatch: string | null,
): WorkspaceSettingsRead {
  forcedSaveFailure(false);
  if (variant() === "workspaceSettingsInvalid")
    throw structuredClone(workspaceSettingsFixtures.invalid);
  return settingsKeys.run(key, body, () => {
    const current = stored(workspaceId);
    conflictOnce(workspaceId, current);
    if (ifMatch !== etag(current.version))
      throw structuredClone(workspaceSettingsFixtures.contentChanged);
    refuse(workspaceId, body);
    const next = { ...current, ...body, version: current.version + 1 };
    settingsHeld.set(workspaceId, next);
    setMockWorkspaceSettings(workspaceId, {
      name: next.name,
      time_zone: next.time_zone,
    });
    return mockSettings(workspaceId);
  });
}

export function saveMockKpi(
  workspaceId: string,
  slot: number,
  body: KpiSettingUpdate,
  key: string,
  ifMatch: string | null,
): KpiSetting {
  forcedSaveFailure(true);
  return kpiKeys.run(key, { slot, body }, () => {
    const rows = storedKpis(workspaceId);
    const row = rows.find((each) => each.slot === slot);
    if (!row) throw appError("not_found", { status: 404 });
    if (ifMatch !== etag(row.version))
      throw structuredClone(workspaceSettingsFixtures.contentChanged);
    if (kpiAccess(workspaceId).length)
      throw structuredClone(problemFixtures.forbidden);
    const next = { ...row, ...body, version: row.version + 1 };
    kpisHeld.set(
      workspaceId,
      rows.map((each) => (each.slot === slot ? next : each)),
    );
    return structuredClone(next);
  });
}

export function resetWorkspaceSettingsMock(): void {
  settingsHeld.clear();
  kpisHeld.clear();
  settingsKeys.reset();
  kpiKeys.reset();
  conflicted = false;
  resetMockWorkspaceSettings();
}
// Mock only: J6's settings and KPI limits as saved, with If-Match, keys, refusals by capability, and the failures the toolbar forces.
