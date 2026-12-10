export const AGENT_SETTINGS_VARIANTS = [
  "agentSettingsObserve",
  "agentSettingsReviewerFirst",
  "agentSettingsMfaRequired",
  "agentSettingsChanged",
  "agentSettingsSaveError",
  "agentSettingsSaveTimeout",
  "agentSettingsSaveRateLimited",
  "agentSettingsSaveForbidden",
  "agentSettingsReadFails",
  "approversNobodyNamed",
  "approversNotAllowed",
  "approversReadFails",
  "senderAllowlistLong",
  "senderAllowlistEmpty",
  "senderAlreadyAllowed",
  "senderRemoveFails",
  "senderAllowlistReadFails",
  "fileRulesReadFails",
] as const;

export type AgentSettingsVariant = (typeof AGENT_SETTINGS_VARIANTS)[number];
// The variants the scenario switcher lists for J10 under Email agent: each saved state, each refused write and each part's failed read.
