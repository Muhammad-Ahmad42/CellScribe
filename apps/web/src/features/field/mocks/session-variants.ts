export const SESSION_VARIANT_NAMES = [
  "sessionBaselineLinked",
  "sessionAfterWaiting",
  "sessionAfterChecking",
  "sessionAfterFailed",
  "sessionAfterNotEnough",
  "sessionArrivingEmpty",
  "sessionRouteFails",
  "sessionMoreFails",
  "sessionExportFails",
  "sessionExportRateLimited",
] as const;

export type SessionVariant = (typeof SESSION_VARIANT_NAMES)[number];

export const SESSION_VARIANTS: readonly string[] = SESSION_VARIANT_NAMES;
// K14's switcher variants (K14 §6): the after session in each verdict state, the baseline linked, nothing arrived, and each part failing.
