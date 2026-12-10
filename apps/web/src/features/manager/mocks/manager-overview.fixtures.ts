import type {
  ImpactCount,
  ManagerOverview,
} from "../schemas/manager-overview-schema";

const CHECKED = "2026-11-18T05:40:00Z";
const DAYS = [
  "2026-11-04",
  "2026-11-05",
  "2026-11-06",
  "2026-11-07",
  "2026-11-08",
  "2026-11-09",
  "2026-11-10",
  "2026-11-11",
  "2026-11-12",
  "2026-11-13",
  "2026-11-14",
  "2026-11-15",
  "2026-11-16",
  "2026-11-17",
];

const AVAILABILITY = [
  99.4, 99.3, 99.5, 99.4, 99.2, 99.3, 99.5, 99.4, 99.3, 99.1, 99.2, 99.0, 99.1,
  99.2,
];
const CRITICAL = [2, 3, 2, 2, 1, 2, 3, 3, 2, 3, 3, 3, 3, 4];
const MAJOR = [8, 9, 7, 9, 8, 10, 9, 10, 9, 11, 10, 10, 10, 11];
const USERS = [
  1120, 1180, 1090, 1240, 1310, 1280, 1350, 1420, 1390, 1480, 1530, 1590, 1620,
  1760,
];
const ATTEMPTS = [
  2980, 3120, 2890, 3340, 3560, 3490, 3780, 3940, 3870, 4150, 4320, 4480, 4560,
  4812,
];

const ok = <T>(value: T) => ({
  status: "ok" as const,
  checked_at: CHECKED,
  trace_id: null,
  value,
});

const users: ImpactCount = {
  count: 1760,
  missing_reason: null,
  line: "5G users kept on LTE only",
  trend: USERS,
};

const attempts: ImpactCount = {
  count: 4812,
  missing_reason: null,
  line: "failed attempts",
  trend: ATTEMPTS,
};

const referenceDay: ManagerOverview = {
  day: "2026-11-17",
  workspace_name: "North region",
  days: DAYS,
  window_days: 14,
  availability: ok({
    kpi: {
      code: "availability",
      name: "Availability",
      unit: "%",
      better: "higher",
    },
    value: 99.2,
    missing_reason: null,
    target: 99.0,
    below_target: false,
    trend: AVAILABILITY,
  }),
  issues: ok({
    critical: 4,
    major: 11,
    total: 31,
    trend_critical: CRITICAL,
    trend_major: MAJOR,
  }),
  impact: ok({
    users,
    attempts,
    basis: "Over the day's episodes, each cell counted once",
  }),
  partial: null,
  stale: null,
  checked_at: CHECKED,
};

const last = <T>(values: T[], size: number) =>
  values.slice(values.length - size);

function shortHistory(): ManagerOverview {
  const size = 5;
  const view = structuredClone(referenceDay);
  view.days = last(DAYS, size);
  const kept = (values: (number | null)[]) => last(values, size);
  if (view.availability.value) {
    view.availability.value.trend = kept(AVAILABILITY);
  }
  if (view.issues.value) {
    view.issues.value.trend_critical = kept(CRITICAL);
    view.issues.value.trend_major = kept(MAJOR);
  }
  if (view.impact.value) {
    view.impact.value.users.trend = kept(USERS);
    view.impact.value.attempts.trend = kept(ATTEMPTS);
  }
  return view;
}

function noCounters(): ManagerOverview {
  const view = structuredClone(referenceDay);
  const gone = (line: string): ImpactCount => ({
    count: null,
    missing_reason: { code: "not_counted", text: "No counters in the source" },
    line,
    trend: DAYS.map(() => null),
  });
  if (view.impact.value) {
    view.impact.value.users = gone(users.line);
    view.impact.value.attempts = gone(attempts.line);
  }
  return view;
}

export const managerOverviewFixtures = {
  referenceDay,
  notEnough: shortHistory(),
  noCounters: noCounters(),
  partial: {
    ...referenceDay,
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
    },
  } satisfies ManagerOverview,
  stale: {
    ...referenceDay,
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  } satisfies ManagerOverview,
  noAnalysis: {
    ...referenceDay,
    day: null,
    days: [],
  } satisfies ManagerOverview,
} as const;
// H1's fixtures (H1 §6, §8): the reference day, a short history, missing counts, partial and stale marks, and no analysis yet.
