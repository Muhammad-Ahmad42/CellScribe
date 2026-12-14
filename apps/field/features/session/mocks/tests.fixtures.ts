import type { RadioSummary, TestResult } from "../schemas/results";
import type { TestKind } from "../schemas/session";

type Figures = { value: number; jitter?: number; ended: string };

function radio(
  cell: string,
  rsrp: number,
  rsrq: number,
  sinr: number,
): RadioSummary {
  return { cell, mode: "sa", rsrp, rsrq, sinr, handover_to: null };
}

function done(
  point: number,
  kind: TestKind,
  figures: Figures,
  at: RadioSummary,
): TestResult {
  return {
    id: `result-${point}-${kind}`,
    point_id: `point-0412-${point}`,
    kind,
    ended_at: figures.ended,
    value: figures.value,
    jitter_ms: figures.jitter ?? null,
    state: "done",
    stop_reason: null,
    radio: at,
    replaced: false,
  };
}

function pointResults(
  point: number,
  values: [number, number, number, number],
  minute: string,
  at: RadioSummary,
): TestResult[] {
  const [latency, download, upload, web] = values;
  const ended = `2026-11-18T05:${minute}:00Z`;
  return [
    done(
      point,
      "latency",
      { value: latency, jitter: latency / 4.5, ended },
      at,
    ),
    done(point, "download", { value: download, ended }, at),
    done(point, "upload", { value: upload, ended }, at),
    done(point, "web", { value: web, ended }, at),
  ];
}

const p1 = radio("NR_0412_2", -88, -11, 14);
const p2 = radio("NR_0412_2", -93, -12, 11);
const p3 = radio("NR_0412_3", -97, -13, 8);

const point1 = pointResults(1, [18, 236, 41.5, 1.4], "04", p1).map((result) =>
  result.kind === "latency" ? { ...result, jitter_ms: 4 } : result,
);
const point2 = pointResults(2, [21, 198, 36.2, 1.6], "15", p2).map((result) =>
  result.kind === "latency" ? { ...result, jitter_ms: 5 } : result,
);
const point3 = pointResults(3, [24, 151, 28.9, 1.9], "26", p3).map((result) =>
  result.kind === "latency"
    ? { ...result, jitter_ms: 6 }
    : result.kind === "download"
      ? {
          ...result,
          radio: { ...p3, cell: "NR_0412_2", handover_to: "NR_0412_3" },
        }
      : result,
);

function notRun(point: number, kind: TestKind): TestResult {
  return {
    ...done(point, kind, { value: 0, ended: "2026-11-18T05:39:46Z" }, p2),
    value: null,
    state: "notRun",
    radio: null,
  };
}

const lostDownload: TestResult = {
  ...done(2, "download", { value: 0, ended: "2026-11-18T05:39:46Z" }, p2),
  value: null,
  state: "stopped",
  stop_reason: "signal_lost",
  radio: null,
};

const failedPoint2 = [
  done(
    2,
    "latency",
    { value: 21, jitter: 5, ended: "2026-11-18T05:39:30Z" },
    p2,
  ),
  lostDownload,
  notRun(2, "upload"),
  notRun(2, "web"),
];

export const pointMeta = [
  { number: 1, taken_at: "2026-11-18T05:04:00Z", accuracy_m: 6, distance_m: 4 },
  { number: 2, taken_at: "2026-11-18T05:15:00Z", accuracy_m: 5, distance_m: 7 },
  { number: 3, taken_at: "2026-11-18T05:26:00Z", accuracy_m: 8, distance_m: 3 },
];

export const markedFixture = [
  { number: 1, taken_at: "2026-11-18T05:21:00Z", cell: "NR_0412_2", rsrp: -95 },
];

export const testsFixtures = {
  done: [...point1, ...point2, ...point3],
  failedMidway: [...point1, ...failedPoint2],
  replaced: [
    ...point1,
    { ...lostDownload, id: "result-2-download-early", replaced: true },
    ...point2,
    ...point3,
  ],
  running: [
    done(
      1,
      "latency",
      { value: 18, jitter: 4, ended: "2026-11-18T05:39:00Z" },
      p1,
    ),
  ],
  runningLive: { kind: "download" as const, elapsed_s: 8, live_value: 212 },
};

export const SCRIPT_SECONDS: Record<TestKind, number> = {
  latency: 3,
  download: 15,
  upload: 15,
  web: 2,
};

export const LIVE_FIGURES: Record<
  TestKind,
  { value: number; jitter: number | null }
> = {
  latency: { value: 18, jitter: 4 },
  download: { value: 236, jitter: null },
  upload: { value: 41.5, jitter: null },
  web: { value: 1.4, jitter: null },
};
// Test fixtures (K5 §6, K6 §6): Site 0412's three points done, the download lost at point 2, a rerun, and the running download.
