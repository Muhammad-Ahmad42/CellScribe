export const COMPLIANCE_VARIANTS = [
  "packDraft",
  "packSent",
  "packRejected",
  "packExpired",
  "packGenerating",
  "packFailed",
  "packFigureHeld",
  "packCellsFail",
  "packRateLimited",
  "packNotFound",
  "packSaveChanged",
  "packSubmitTimeout",
  "packSubmitTaken",
  "packDecisionChanged",
  "packDecisionTaken",
] as const;

export type ComplianceVariant = (typeof COMPLIANCE_VARIANTS)[number];
// The variants the scenario switcher lists for G3 under Reports: week 46 in each state, a held figure, and each refused read or write.
