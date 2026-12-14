import type {
  Baseline,
  FieldPoint,
  TestKind,
  Unit,
  ValidationChange,
  ValidationPoint,
  ValidationRun,
  Verdict,
} from "../schemas/validation";

type Figure = readonly [before: number, after: number, change: number];

const TESTS: readonly { test: TestKind; unit: Unit }[] = [
  { test: "download", unit: "Mbps" },
  { test: "upload", unit: "Mbps" },
  { test: "latency", unit: "ms" },
  { test: "web", unit: "s" },
];

const FIGURES: readonly (readonly Figure[])[] = [
  [
    [96.4, 182, 85.6],
    [18.2, 31.4, 13.2],
    [34, 22, -12],
    [2.8, 1.7, -1.1],
  ],
  [
    [88.1, 170, 81.9],
    [16.5, 29.8, 13.3],
    [38, 24, -14],
    [3.1, 1.8, -1.3],
  ],
  [
    [72.6, 149, 76.4],
    [12.9, 25.1, 12.2],
    [41, 27, -14],
    [3.4, 2.0, -1.4],
  ],
  [
    [64.9, 138, 73.1],
    [11.2, 23.6, 12.4],
    [44, 29, -15],
    [3.7, 2.2, -1.5],
  ],
];

const DISTANCES = [9, 6, 11, 8];
const RADIUS_M = 25;

type PointOptions = { before: boolean; after: boolean };

export function points0174({ before, after }: PointOptions): ValidationPoint[] {
  return FIGURES.map((figures, index) => ({
    id: `point-0174-${index + 1}`,
    number: index + 1,
    radius_m: RADIUS_M,
    distance_m: after ? (DISTANCES[index] ?? null) : null,
    tests: TESTS.map((kind, row) => ({
      ...kind,
      before: before ? (figures[row]?.[0] ?? null) : null,
      after: after ? (figures[row]?.[1] ?? null) : null,
    })),
  }));
}

function fieldPoints(): FieldPoint[] {
  return FIGURES.flatMap((figures, index) =>
    TESTS.map((kind, row) => ({
      ...kind,
      name: `Point ${index + 1}`,
      before: figures[row]?.[0] ?? null,
      after: figures[row]?.[1] ?? null,
      difference: figures[row]?.[2] ?? null,
    })),
  );
}

export const change0174: ValidationChange = {
  id: "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  summary: "X2 link repaired on ring R-12",
  ticket_ref: "CR-2291",
  status: "done",
  planned_at: "2026-11-18T04:00:00Z",
  done_at: "2026-11-18T04:00:00Z",
  after_window_end: "2026-11-21T04:00:00Z",
  window_days: 3,
  phase: "validation",
};

export const PIXEL_8 = { model: "Pixel 8", os: "Android 14" };

export const baseline0174: Baseline = {
  recorded_at: "2026-11-17T12:10:00Z",
  ended_at: "2026-11-17T12:52:00Z",
  by_name: "Hamza Qureshi",
  phone: PIXEL_8,
  server: "North region speed test",
};

export const runSaved: ValidationRun = {
  session_id: "019a9c20-1a2b-7c3d-8e4f-5a6b7c8d9e07",
  started_at: "2026-11-18T11:05:00Z",
  ended_at: "2026-11-18T11:48:00Z",
  state: "saved",
  synced_at: null,
  server: "North region speed test",
};

export const runSynced: ValidationRun = {
  ...runSaved,
  state: "synced",
  synced_at: "2026-11-18T11:51:00Z",
};

const waiting: Verdict = {
  state: "waiting_for_window",
  decided_at: null,
  target: null,
  guards: null,
  field_joined: false,
  field_result: null,
};

export const verdicts = {
  waitingForWindow: waiting,
  checking: { ...waiting, state: "checking" },
  pass: {
    state: "pass",
    decided_at: "2026-11-21T04:05:00Z",
    target: {
      kpi_name: "PSCell change success",
      before: 74.5,
      after: 92.0,
      unit: "%",
      result: "improved",
    },
    guards: { held: 4, worse_beyond: 0 },
    field_joined: true,
    field_result: { points: fieldPoints() },
  },
  notEnoughData: {
    ...waiting,
    state: "not_enough_data",
    decided_at: "2026-11-21T04:05:00Z",
  },
} satisfies Record<string, Verdict>;

export const failVerdict: Verdict = {
  ...verdicts.pass,
  state: "fail",
  guards: { held: 3, worse_beyond: 1 },
};
// Site 0174's parts for K7: the four points' before and after figures, the change CR-2291, its baseline, the run and D10's verdicts.
