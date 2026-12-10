import type {
  EnergyCandidate,
  EnergySavingPage,
  EnergyWindow,
  Guardrail,
} from "../schemas/energy-schema";

export const ENERGY_PROPOSAL_ID = "019a8d27-8172-73a4-95b6-2b3c4d5e6f78";

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const WORK_DAYS = [1, 2, 3, 4, 5];

const night = (
  start_hour: number,
  end_hour: number,
  weekdays: number[] = EVERY_DAY,
): EnergyWindow => ({ start_hour, end_hour, weekdays });

const drop = (now: number): Guardrail => ({
  kpi_name: "Drop rate",
  limit: "Stays below 1.0%",
  now,
  unit: "%",
  state: "holds",
});

const access = (now: number | null): Guardrail => ({
  kpi_name: "Accessibility",
  limit: "Stays above 99.0%",
  now,
  unit: "%",
  state: now === null ? "unknown" : "holds",
});

const candidate = (
  n: number,
  cell_name: string,
  rest: Pick<EnergyCandidate, "kind" | "window" | "guardrails">,
): EnergyCandidate => ({
  id: `019a9100-0000-7000-8000-00000000000${n}`,
  cell_id: 4180 + n,
  cell_name,
  site_name: `Site ${cell_name.split("_")[1]}`,
  proposal_id: null,
  allowed_actions: ["send_for_approval"],
  withheld_actions: [],
  ...rest,
});

export const energyCandidates: readonly EnergyCandidate[] = [
  candidate(1, "NR_0174_1", {
    kind: "low_traffic_window",
    window: null,
    guardrails: [drop(0.6), access(null)],
  }),
  candidate(2, "NR_0412_2", {
    kind: "sleep_mode",
    window: night(1, 5),
    guardrails: [drop(0.4), access(99.4)],
  }),
  candidate(3, "NR_0412_3", {
    kind: "low_traffic_window",
    window: night(2, 4, WORK_DAYS),
    guardrails: [drop(0.5), access(99.6)],
  }),
  candidate(4, "NR_0528_1", {
    kind: "sleep_mode",
    window: night(0, 4),
    guardrails: [drop(0.3), access(99.7)],
  }),
];

export const energySample: EnergySavingPage = {
  data: [...energyCandidates],
  next_cursor: null,
  granularity: "hourly",
  as_of: "2026-11-17T20:00:00Z",
  stale: null,
};

export const energyEmpty: EnergySavingPage = { ...energySample, data: [] };

export const energyDailyOnly: EnergySavingPage = {
  ...energyEmpty,
  granularity: "daily",
};

export const energyStale: EnergySavingPage = {
  ...energySample,
  as_of: "2026-11-15T20:00:00Z",
  stale: { last_file_at: "2026-11-16T03:12:00Z", usual_at: "06:00" },
};
// D13's fixtures (D13 §6): four candidates with placeholder guardrails (D13-Q4), and the empty, daily-only and stale pages.
