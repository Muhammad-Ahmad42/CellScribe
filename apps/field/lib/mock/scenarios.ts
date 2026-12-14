export const SHARED_SCENARIOS = [
  "default",
  "empty",
  "error",
  "partial",
  "slow",
  "noPermission",
  "stale",
  "offline",
  "revoked",
  "accessChanged",
] as const;

export const ENROLMENT_SCENARIOS = [
  "tooOld",
  "noScreenLock",
  "noBrowser",
  "signInCancelled",
  "signInRefused",
  "signInServiceDown",
  "signInMisconfigured",
  "signInTookTooLong",
  "rateLimited",
  "signInTooOld",
  "signInExpired",
  "setupFailed",
  "deviceExpired",
  "signedOut",
] as const;

export const SCENARIOS = [...SHARED_SCENARIOS, ...ENROLMENT_SCENARIOS] as const;

export type Scenario = (typeof SCENARIOS)[number];

export type BootState = "notEnrolled" | "enrolled";
// The scenarios of the development menu: the web's shared ones, the phone's own, and K1's.
