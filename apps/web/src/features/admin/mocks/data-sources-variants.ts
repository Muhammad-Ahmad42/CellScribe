export const DATA_SOURCES_PAGES = {
  sourcesPaused: "paused",
  sourcesFailing: "failing",
  sourcesDisconnected: "disconnected",
  sourcesTestProblems: "testProblems",
  sourcesTestFailed: "testFailed",
} as const;

export const DATA_SOURCES_WRITE_FAILURES = {
  sourcesWriteConflict: "contentChanged",
  sourcesWriteFails: "unavailable",
  sourcesWriteRateLimited: "rateLimited",
} as const;

export const SOURCES_TEST_RUNNING = "sourcesTestRunning";
export const SOURCES_IMPORT_FAILS = "sourcesImportFails";
export const SOURCES_WITH_REJECTS = "sourcesWithRejects";
export const SOURCES_UPLOAD_DROPS = "sourcesUploadDrops";

export const DATA_SOURCES_VARIANTS: readonly string[] = [
  ...Object.keys(DATA_SOURCES_PAGES),
  SOURCES_TEST_RUNNING,
  SOURCES_IMPORT_FAILS,
  SOURCES_WITH_REJECTS,
  SOURCES_UPLOAD_DROPS,
  ...Object.keys(DATA_SOURCES_WRITE_FAILURES),
];
// J7's switcher variants (J7 §8): each source state, a running or failed test, the site read failing alone, rejected rows, failed writes.
