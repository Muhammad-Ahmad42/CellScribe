export const ACTION_LIBRARY_SHAPES = {
  actionLibraryWithHints: "withHints",
  actionLibraryWithRetired: "withRetired",
  actionLibraryOrphaned: "orphaned",
  actionLibraryLong: "long",
} as const;

export const ACTION_LIBRARY_NO_CAUSES = "actionLibraryNoCauses";

export const ACTION_LIBRARY_WRITE_FAILURES = {
  actionLibraryInvalid: "validation",
  actionLibraryConflict: "contentChanged",
  actionLibraryGone: "gone",
  actionLibraryTitleTaken: "titleTaken",
  actionLibraryWriteTimeout: "timeout",
  actionLibraryWriteRateLimited: "rateLimited",
  actionLibraryWriteForbidden: "forbidden",
} as const;

export const ACTION_LIBRARY_VARIANTS: readonly string[] = [
  ...Object.keys(ACTION_LIBRARY_SHAPES),
  ACTION_LIBRARY_NO_CAUSES,
  ...Object.keys(ACTION_LIBRARY_WRITE_FAILURES),
];
// J13's switcher variants (J13 §8): hints, retired, a cause gone, a long library, no causes, and each refused or failed write.
