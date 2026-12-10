export const NETWORK_HEALTH_VARIANT_NAMES = [
  "networkHealthNoGroups",
  "networkHealthNoBaseline",
  "networkHealthNoMatch",
  "networkHealthUnknownGroup",
  "networkHealthTilesFail",
  "networkHealthNoWebgl",
  "networkHealthGroupsFail",
  "networkHealthMoreFails",
] as const;

export type NetworkHealthVariant =
  (typeof NETWORK_HEALTH_VARIANT_NAMES)[number];

export const NETWORK_HEALTH_VARIANTS: readonly string[] =
  NETWORK_HEALTH_VARIANT_NAMES;
// D6's switcher variants (D6 §8): no groups, gaps, no match, an unknown group, tiles or WebGL failing, the groups or the next page failing.
