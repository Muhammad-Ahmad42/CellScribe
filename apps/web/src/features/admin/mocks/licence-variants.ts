export const LICENCE_VARIANTS = [
  "licenceExpiring",
  "licenceGrace",
  "licenceReadOnly",
  "licenceNoLimits",
  "licenceNone",
  "licenceNoManage",
  "licenceMalformed",
  "licenceBadSignature",
  "licenceOtherOrganisation",
  "licenceInstallFails",
  "licenceRateLimited",
] as const;

export type LicenceVariant = (typeof LICENCE_VARIANTS)[number];
// J19's switcher variants under Admin (J19 §8): each state of the licence, no right to upload, each refusal and a failed install.
