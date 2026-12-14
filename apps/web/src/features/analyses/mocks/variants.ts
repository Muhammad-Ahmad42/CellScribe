export const ANALYSES_VARIANT_NAMES = [
  "earlier",
  "checking",
  "notScored",
  "running",
  "failed",
  "loadFailed",
  "superseded",
  "noReport",
  "notFound",
  "runWillFail",
  "failedRetryable",
  "stopping",
  "cancelled",
  "notEnoughData",
  "notesUnavailable",
  "startFails",
  "startTimesOut",
  "startRateLimited",
  "noGroups",
  "uploadDropped",
  "fileWillFail",
  "fileInfected",
  "scannerDown",
  "belowThreshold",
  "notAnalysed",
  "lateFiles",
  "cellsNone",
  "cellsFail",
] as const;

export type AnalysesVariant = (typeof ANALYSES_VARIANT_NAMES)[number];

export const ANALYSES_VARIANTS: readonly string[] = ANALYSES_VARIANT_NAMES;
// The analyses variants the scenario switcher lists (D1 §8, E5, E6 §8): an older load, a running, failed or unloaded day, other runs.
