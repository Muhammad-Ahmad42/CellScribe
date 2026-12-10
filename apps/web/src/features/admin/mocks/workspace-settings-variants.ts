export const WORKSPACE_SETTINGS_VARIANTS = [
  "workspaceSettingsKpisFail",
  "workspaceSettingsInvalid",
  "workspaceSettingsConflict",
  "workspaceSettingsKpiSaveFails",
  "workspaceSettingsSaveFails",
  "workspaceSettingsSaveTimeout",
  "workspaceSettingsRateLimited",
  "workspaceSettingsSaveForbidden",
] as const;

export type WorkspaceSettingsVariant =
  (typeof WORKSPACE_SETTINGS_VARIANTS)[number];
// J6's switcher variants (J6 §8): the KPI read failing alone, a 422, a 412, a KPI save failing alone, and the save's other failures.
