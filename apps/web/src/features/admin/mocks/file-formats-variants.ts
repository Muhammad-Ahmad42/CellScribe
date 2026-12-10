export const FILE_FORMATS_VARIANTS = [
  "fileFormatsUnmapped",
  "fileFormatsNotRecognised",
  "fileFormatsRateWithoutCounters",
  "fileFormatsKpisFail",
  "fileFormatsTestProblems",
  "fileFormatsTestFails",
  "fileFormatsTestRunning",
  "fileFormatsTestStartFails",
  "fileFormatsMoreFails",
  "fileFormatsSaveInvalid",
  "fileFormatsSaveConflict",
  "fileFormatsSavePartial",
  "fileFormatsSaveFails",
  "fileFormatsSaveRateLimited",
  "fileFormatsSaveForbidden",
  "fileFormatsLoadFails",
] as const;

export type FileFormatsVariant = (typeof FILE_FORMATS_VARIANTS)[number];
// J8's variants the scenario switcher lists (J8 §6, §8): other files and KPIs, each test result, and each way a save or a load fails.
