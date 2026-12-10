export const BRANDING_VARIANTS = [
  "brandingConflict",
  "brandingPartialSave",
  "brandingSaveError",
  "brandingSaveTimeout",
  "brandingRateLimited",
  "brandingSaveForbidden",
  "brandingLogoRefused",
  "brandingRemoveFails",
] as const;

export type BrandingVariant = (typeof BRANDING_VARIANTS)[number];
// J20's switcher variants under Admin (J20 §8): the save's conflict, partial save, failures and refusals, and a removal that fails.
