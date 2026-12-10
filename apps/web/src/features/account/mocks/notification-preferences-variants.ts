export const PREFERENCES_VARIANTS = [
  "preferencesWorkspaceAdmin",
  "preferencesSaveFails",
  "preferencesSaveTimeout",
  "preferencesSaveRateLimited",
  "preferencesSaveForbidden",
] as const;

export type PreferencesVariant = (typeof PREFERENCES_VARIANTS)[number];
// J2's variants the scenario switcher lists (J2 §8): a workspace admin's locked row, and a save that fails each way.
