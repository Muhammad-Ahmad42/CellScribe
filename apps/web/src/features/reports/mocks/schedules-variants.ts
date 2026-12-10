export const SCHEDULES_SOURCE = "reports";

export const SCHEDULES_ALL_PAUSED = "schedulesAllPaused";
export const SCHEDULES_NO_RULES = "schedulesNoRules";
export const SCHEDULES_NO_GROUPS = "schedulesNoGroups";
export const SCHEDULES_NO_LIST = "schedulesNoList";

export const SCHEDULES_WRITE_FAILURES = {
  schedulesSaveConflict: "contentChanged",
  schedulesRuleExists: "alertRuleExists",
  schedulesWriteForbidden: "forbidden",
  schedulesNotFound: "notFound",
  schedulesSaveFails: "unavailable",
  schedulesSaveTimeout: "timeout",
  schedulesWriteRateLimited: "rateLimited",
} as const;

export const SCHEDULES_VARIANTS: readonly string[] = [
  SCHEDULES_ALL_PAUSED,
  SCHEDULES_NO_RULES,
  SCHEDULES_NO_GROUPS,
  SCHEDULES_NO_LIST,
  ...Object.keys(SCHEDULES_WRITE_FAILURES),
];
// J12's switcher variants (J12 §8): all paused, no rules, no groups, no list, and each way a write fails.
