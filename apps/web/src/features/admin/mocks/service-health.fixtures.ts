import type {
  AiSpend,
  DataHealthTrend,
  HealthAlert,
  HealthMailbox,
  HealthQueue,
  ReportArrival,
  ServiceHealth,
} from "../schemas/service-health-schema";

const CHECKED = "2026-11-18T05:40:00Z";
const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const SCORES = [94, 95, 93, 96, 94, 93, 95, 94, 96, 95, 93, 94, 90, 92];

const ok = <T>(value: T) => ({
  status: "ok" as const,
  checked_at: CHECKED,
  trace_id: null,
  value,
});

const mailbox: HealthMailbox = {
  id: "019a6f40-7c1d-7e2a-9b3f-4d5e6f7a8b90",
  address: "kpi-reports@mail.cellscribe.example",
  kind: "routing",
  state: "connected",
  state_since: "2026-11-02T06:00:00Z",
  last_received_at: "2026-11-18T05:37:00Z",
};

const report: ReportArrival = {
  source_id: "019a6f41-2b3c-7d4e-8f5a-6b7c8d9e0f12",
  source_label: "OSS daily KPI report",
  usual_at: "06:00",
  alert_after: "06:30",
  last_arrived_at: "2026-11-18T03:12:00Z",
  state: "arrived",
  late_minutes: null,
};

const queue: HealthQueue = {
  running: 3,
  waiting: 4,
  failed: 1,
  oldest_waiting_at: "2026-11-18T05:36:00Z",
  files_in_progress: [],
  checked_at: CHECKED,
};

const trend = (scores: readonly (number | null)[]): DataHealthTrend => ({
  threshold: 80,
  latest_load_id: LOAD_ID,
  days: scores.map((score, index) => ({
    day: `2026-11-${String(index + 4).padStart(2, "0")}`,
    score,
    missing_reason:
      score === null
        ? { code: "file_unreadable", text: "No file for this day" }
        : null,
  })),
});

const spend: AiSpend = {
  day: "2026-11-18",
  spent: 1.84,
  budget: 5,
  currency: "USD",
  state: "within",
  held_jobs: 0,
  resets_at: "2026-11-18T21:00:00Z",
};

const referenceMorning: ServiceHealth = {
  generated_at: CHECKED,
  alerts: [],
  mailbox: ok(mailbox),
  reports: ok([report]),
  queue: ok(queue),
  data_health: ok(trend(SCORES)),
  ai_spend: ok(spend),
};

const alert = (
  kind: HealthAlert["kind"],
  severity: HealthAlert["severity"],
  params: HealthAlert["params"],
  since = CHECKED,
): HealthAlert => ({ kind, severity, since, params });

const SPEND_ALERT = { budget: 5, currency: "USD", resets_at: spend.resets_at };

export const serviceHealthFixtures = {
  referenceMorning,
  reportLate: {
    ...referenceMorning,
    alerts: [
      alert("report_late", "warning", {
        late_minutes: 160,
        usual_at: "06:00",
        last_arrived_at: "2026-11-17T03:12:00Z",
      }),
    ],
    reports: ok([
      {
        ...report,
        state: "late",
        late_minutes: 160,
        last_arrived_at: "2026-11-17T03:12:00Z",
      },
    ]),
  },
  healthLow: {
    ...referenceMorning,
    alerts: [
      alert("data_health_low", "warning", {
        day: "2026-11-17",
        score: 74,
        threshold: 80,
        load_id: LOAD_ID,
      }),
    ],
    data_health: ok(trend([...SCORES.slice(0, 13), 74])),
  },
  overBudget: {
    ...referenceMorning,
    alerts: [
      alert("ai_spend_over", "warning", { spent: 5.62, ...SPEND_ALERT }),
    ],
    ai_spend: ok({ ...spend, spent: 5.62, state: "over", held_jobs: 2 }),
  },
  aiStopped: {
    ...referenceMorning,
    alerts: [
      alert("ai_spend_stopped", "critical", { spent: 6.12, ...SPEND_ALERT }),
    ],
    ai_spend: ok({ ...spend, spent: 6.12, state: "stopped", held_jobs: 5 }),
  },
  mailboxDisconnected: {
    ...referenceMorning,
    alerts: [
      alert("mailbox_disconnected", "critical", {}, "2026-11-18T02:40:00Z"),
    ],
    mailbox: ok({
      ...mailbox,
      state: "disconnected",
      state_since: "2026-11-18T02:40:00Z",
      last_received_at: "2026-11-18T02:31:00Z",
    }),
  },
  jobsWaiting: {
    ...referenceMorning,
    alerts: [
      alert("jobs_waiting", "warning", {
        job_count: 2,
        oldest_waiting_at: "2026-11-18T05:26:00Z",
      }),
    ],
    queue: ok({
      ...queue,
      failed: 0,
      oldest_waiting_at: "2026-11-18T05:26:00Z",
    }),
  },
  noBudget: {
    ...referenceMorning,
    ai_spend: ok({ ...spend, budget: null, state: "no_budget" }),
  },
  missingDay: {
    ...referenceMorning,
    data_health: ok(trend([...SCORES.slice(0, 11), null, 90, 92])),
  },
  queueUnavailable: {
    ...referenceMorning,
    queue: {
      status: "unavailable",
      checked_at: CHECKED,
      trace_id: "5e2a7c9b1d3f4a6c8e0b2d4f6a8c1e3b",
      value: null,
    },
  },
} satisfies Record<string, ServiceHealth>;
// J21's health fixtures (J21 §6): the reference morning at 08:40 in Asia/Riyadh, then one alert or one part's state in each variant.
