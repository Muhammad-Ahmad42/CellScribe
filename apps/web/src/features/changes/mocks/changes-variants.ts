export const CHANGES_VARIANT_NAMES = [
  "changesNoneMatch",
  "changesMoreFails",
  "changesRegisterTimeout",
  "changesRegisterRateLimited",
  "changesUnknownCell",
  "changesCellSearchFails",
] as const;

export type ChangesVariant = (typeof CHANGES_VARIANT_NAMES)[number];

export const CHANGES_VARIANTS: readonly string[] = CHANGES_VARIANT_NAMES;
// D9's switcher variants (D9 §6, §8): a verdict with no row, Show more failing, the register failing, a 422 cell, the search failing.
