export const ISSUE_PREVIEW_VARIANTS = [
  "previewMissingValue",
  "previewNotEnoughData",
  "previewNotFound",
  "previewForbidden",
  "previewFails",
  "previewRateLimited",
  "previewAssignFails",
] as const;
// O16's scenario switcher variants (O16 §8): a missing value, not enough data, 404, 403, a failed or rate-limited read and a failed Assign.
