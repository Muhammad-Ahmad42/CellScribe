import { shiftDay } from "@/lib/format";

import type {
  DayScore,
  EmailType,
  Operations,
  OperationsPeriod,
} from "../schemas/operations-schema";

const CHECKED = "2026-11-18T05:40:00Z";
const LAST_DAY = "2026-11-17";

const ok = <T>(value: T) => ({
  status: "ok" as const,
  checked_at: CHECKED,
  trace_id: null,
  value,
});

const TYPES: readonly [EmailType, number, number, number][] = [
  ["kpi_report", 14, 14, 0],
  ["analysis_request", 46, 30, 11],
  ["complaint", 9, 0, 0],
  ["alarm_notice", 12, 8, 0],
  ["change_completed", 11, 6, 0],
  ["management_request", 4, 0, 2],
  ["unknown", 3, 2, 0],
];

const SCORES = [
  88, 90, 91, 89, 87, 90, 92, 91, 90, 93, 91, 92, 90, 92, 86, 88, 89, 90, 87,
  91, 89, 90, 92, 88, 90, 91, 89, 90, 91, 92,
];

const scaled = (value: number, days: number) =>
  value === 0 ? 0 : Math.max(1, Math.round((value * days) / 14));

function emailsFor(days: number) {
  const by_type = TYPES.map(([email_type, count, own, approved]) => ({
    email_type,
    count: scaled(count, days),
    sent_on_its_own: Math.floor((own * days) / 14),
    approved_then_sent: Math.floor((approved * days) / 14),
  }));
  const total = by_type.reduce((sum, row) => sum + row.count, 0);
  return { total, by_type };
}

const LATE = [
  {
    report_id: "019a8c39-5f76-7087-9198-d2a3b4c5d601",
    title: "Daily KPI report",
    due_at: "2026-11-15T04:00:00Z",
    sent_at: "2026-11-15T04:25:00Z",
  },
  {
    report_id: "019a8c39-5f76-7087-9198-d2a3b4c5d602",
    title: "Weekly KPI report",
    due_at: "2026-11-08T04:00:00Z",
    sent_at: "2026-11-08T04:40:00Z",
  },
];

function scoresFor(days: number): DayScore[] {
  return SCORES.slice(SCORES.length - days).map((score, index) => ({
    day: shiftDay(LAST_DAY, index - days + 1),
    score,
    missing_reason: null,
  }));
}

function build(period: OperationsPeriod, days: number): Operations {
  const emails = emailsFor(days);
  const own = emails.by_type.reduce((sum, r) => sum + r.sent_on_its_own, 0);
  const approved = emails.by_type.reduce(
    (sum, r) => sum + r.approved_then_sent,
    0,
  );
  const late =
    days === 7 ? LATE.slice(0, 1) : LATE.slice(0, days === 14 ? 1 : 2);
  return {
    period,
    from: shiftDay(LAST_DAY, 1 - days),
    to: LAST_DAY,
    days_in_period: days,
    days_with_data: days,
    emails: ok(emails),
    replies: ok({
      total: own + approved,
      sent_on_its_own: own,
      approved_then_sent: approved,
      waiting: 0,
    }),
    reports: ok({
      total: days,
      on_time: days - late.length,
      late: late.length,
      not_delivered: 0,
      late_reports: late,
    }),
    data_health: ok(scoresFor(days)),
    partial: null,
    stale: null,
    checked_at: CHECKED,
  };
}

const last14Days = build("14d", 14);

function empty(): Operations {
  const view = build("14d", 14);
  view.days_with_data = 0;
  view.emails = ok({
    total: 0,
    by_type: TYPES.map(([email_type]) => ({
      email_type,
      count: 0,
      sent_on_its_own: 0,
      approved_then_sent: 0,
    })),
  });
  view.replies = ok({
    total: 0,
    sent_on_its_own: 0,
    approved_then_sent: 0,
    waiting: 0,
  });
  view.reports = ok({
    total: 0,
    on_time: 0,
    late: 0,
    not_delivered: 0,
    late_reports: [],
  });
  view.data_health = ok(
    scoresFor(14).map((day) => ({
      ...day,
      score: null,
      missing_reason: { code: "not_scored_yet", text: "No data arrived" },
    })),
  );
  return view;
}

function noEmails(): Operations {
  const view = empty();
  view.days_with_data = 14;
  view.data_health = last14Days.data_health;
  return view;
}

function partialPeriod(): Operations {
  const view = structuredClone(last14Days);
  view.days_with_data = 9;
  view.data_health = ok(scoresFor(9));
  return view;
}

function withGap(): Operations {
  const view = structuredClone(last14Days);
  const days = view.data_health.value ?? [];
  const gap = days[9];
  if (gap) {
    days[9] = {
      day: gap.day,
      score: null,
      missing_reason: { code: "not_scored_yet", text: "No data arrived" },
    };
  }
  view.days_with_data = 13;
  return view;
}

export const operationsFixtures = {
  last14Days,
  last7Days: build("7d", 7),
  last30Days: build("30d", 30),
  empty: empty(),
  noEmails: noEmails(),
  partialPeriod: partialPeriod(),
  withGap: withGap(),
  partial: {
    ...last14Days,
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
    },
  } satisfies Operations,
  stale: {
    ...last14Days,
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  } satisfies Operations,
} as const;
// H3's fixtures (H3 §6, §8): three periods ending 17 Nov, empty, no emails, a short history, a gap, and the partial and stale marks.
