export const VISITS_VARIANT_NAMES = [
  "visitsLong",
  "visitsMoreFails",
  "visitsNoEngineers",
  "visitsChangeNoPlace",
  "visitsChangeClosed",
  "visitsPointsFail",
  "visitsPlanFails",
  "visitsPlanRateLimited",
  "visitsPlanRefused",
  "visitsAssignFails",
  "visitsAssignHasSessions",
  "visitsAssignChanged",
] as const;

export type VisitsVariant = (typeof VISITS_VARIANT_NAMES)[number];

export const VISITS_VARIANTS: readonly string[] = VISITS_VARIANT_NAMES;
// K13's switcher variants (K13 §8): 60 visits for paging, no field engineers, a change without places or closed, and each write failing.
