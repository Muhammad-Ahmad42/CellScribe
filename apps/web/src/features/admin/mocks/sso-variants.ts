export const SSO_VARIANTS = [
  "ssoLastTestFailed",
  "ssoTestFails",
  "ssoTestTimeout",
  "ssoMfaRequired",
  "ssoNotTested",
  "ssoChanged",
  "ssoSaveInvalid",
  "ssoSaveError",
  "ssoSaveRateLimited",
] as const;

export type SsoVariant = (typeof SSO_VARIANTS)[number];
// J5's switcher variants under Admin (J5 §8): a failed last test, a failing or timed-out test, and each way a save is refused.
