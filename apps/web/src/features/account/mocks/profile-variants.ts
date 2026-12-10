export const PROFILE_VARIANTS = [
  "profileSaveInvalid",
  "profileSaveError",
  "profileSaveTimeout",
  "profileSaveRateLimited",
  "profileSaveForbidden",
  "passwordStartFails",
  "passwordCancelled",
] as const;

export type ProfileVariant = (typeof PROFILE_VARIANTS)[number];
// The variants the scenario switcher lists for J1 under Account: the save's refusals, and the password page failing or cancelled.
