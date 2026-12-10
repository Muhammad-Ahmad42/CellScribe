import type {
  FieldSession,
  SessionSample,
  SessionSamplePage,
  SessionTrack,
} from "../schemas/field-session-schema";
import {
  OMAR_REF,
  PHONE,
  PLAN,
  reading,
  resultOf,
} from "./session-fixture-kit";
import { SESSION_IDS } from "./visits.fixtures";

export const ROUTE_SAMPLES = 612;
export const ROUTE_METRES = 3400;
const START_MS = Date.parse("2026-11-17T07:10:00Z");
const SPAN_MS = 42 * 60 * 1000;
const PAGE = 50;

const place = (share: number) => ({
  lat: 24.7104 + 0.012 * share + 0.0012 * Math.sin(share * 12),
  lon: 46.6751 + 0.0336 * share,
});

function sampleAt(index: number): SessionSample {
  const share = index / (ROUTE_SAMPLES - 1);
  const where = place(share);
  const anchor = 118 + Math.floor(index / 90);
  const silent = index % 9 === 0;
  return {
    at: new Date(START_MS + share * SPAN_MS).toISOString().replace(".000", ""),
    lat: where.lat,
    lon: where.lon,
    serving: reading(
      { id: 4227 + (anchor % 2), name: `NR_0227_${(anchor % 2) + 1}` },
      anchor,
      -86 - ((index * 7) % 28),
      -9 - ((index * 3) % 8) - (index % 2) / 2,
      silent ? null : 18 - ((index * 5) % 24),
      "B3",
      "LTE",
    ),
  };
}

export function samplesPage(
  cursor: string | null,
  total = ROUTE_SAMPLES,
): SessionSamplePage {
  const from = cursor ? Number(atob(cursor)) : 0;
  const to = Math.min(from + PAGE, total);
  const data = Array.from({ length: to - from }, (_, i) => sampleAt(from + i));
  return { data, next_cursor: to < total ? btoa(String(to)) : null, total };
}

export function trackOf(
  sessionId: string,
  share = 1,
  count = ROUTE_SAMPLES,
): SessionTrack {
  const steps = Math.max(1, Math.round(60 * share));
  const spots = Array.from({ length: steps + 1 }, (_, i) =>
    place((i / steps) * share),
  );
  return {
    session_id: sessionId,
    distance_m: Math.round(ROUTE_METRES * share),
    sample_count: count,
    line: {
      type: "LineString",
      coordinates: spots.map((s) => [s.lon, s.lat] as [number, number]),
    },
    times: spots.map((_, i) =>
      new Date(START_MS + (i / steps) * share * SPAN_MS)
        .toISOString()
        .replace(".000", ""),
    ),
  };
}

const SITE_0227 = {
  code: "0227",
  lat: 24.7104,
  lon: 46.6751,
  cells: [
    { id: 4227, name: "NR_0227_1", band: "n78", azimuth_deg: 60 },
    { id: 4228, name: "NR_0227_2", band: "n78", azimuth_deg: 200 },
  ],
};

function route(): Pick<FieldSession, "where" | "points" | "route"> {
  return {
    where: "route",
    points: [],
    route: { distance_m: ROUTE_METRES, sample_count: ROUTE_SAMPLES },
  };
}

const TESTS_ALONG: [FieldSession["results"][number]["test"], number, number][] =
  [
    ["download", 41.2, 0.2],
    ["upload", 9.8, 0.5],
    ["latency", 58, 0.8],
  ];

export const sessionRouteRiverside: FieldSession = {
  id: SESSION_IDS.routeRiverside,
  started_at: "2026-11-17T07:10:00Z",
  ended_at: "2026-11-17T07:52:00Z",
  test_plan: PLAN,
  ...route(),
  phase: null,
  visit: {
    id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e03",
    day: "2026-11-17",
    kind: "complaint",
    reason: "Complaint · Sector 7, Riverside",
    site: SITE_0227,
  },
  recorded_by: OMAR_REF,
  device: PHONE,
  upload: {
    state: "complete",
    samples_received: ROUTE_SAMPLES,
    results_received: 3,
    last_received_at: "2026-11-17T08:04:00Z",
  },
  results: TESTS_ALONG.map(([test, value, share], n) =>
    resultOf({
      prefix: "019a9a99",
      n: n + 1,
      test,
      value,
      at: sampleAt(Math.round(share * ROUTE_SAMPLES)).at,
      place: place(share),
      pointId: null,
    }),
  ),
  nr_reporting: "anchor_only",
  validation: null,
  allowed_actions: ["export"],
  withheld_actions: [],
};

const ARRIVED = 412;

export const sessionArriving0233: FieldSession = {
  ...sessionRouteRiverside,
  id: SESSION_IDS.arriving0233,
  started_at: "2026-11-18T05:05:00Z",
  ended_at: "2026-11-18T05:31:00Z",
  visit: {
    id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    day: "2026-11-18",
    kind: "complaint",
    reason: "Complaint · Station Square",
    site: { ...SITE_0227, code: "0233" },
  },
  route: { distance_m: 2300, sample_count: ARRIVED },
  upload: {
    state: "receiving",
    samples_received: ARRIVED,
    results_received: 1,
    last_received_at: "2026-11-18T05:36:00Z",
  },
  results: ["download", "upload", "latency"].map((test, n) =>
    resultOf({
      prefix: "019a9a98",
      n: n + 1,
      test: test as "download",
      value: n === 0 ? 52.4 : null,
      at: "2026-11-18T05:12:00Z",
      place: place(0.2),
      pointId: null,
    }),
  ),
  nr_reporting: "full",
};

export function sessionArrivingEmpty(): FieldSession {
  return {
    ...sessionArriving0233,
    ended_at: null,
    route: { distance_m: 0, sample_count: 0 },
    upload: {
      state: "receiving",
      samples_received: 0,
      results_received: 0,
      last_received_at: null,
    },
    results: [],
    allowed_actions: [],
    withheld_actions: [
      {
        action: "export",
        code: "nothing_arrived",
        reason: "Nothing from this session has arrived yet.",
        required_roles: [],
      },
    ],
  };
}

export const arrivingSampleCount = ARRIVED;
// K14's route fixtures: the Riverside route (612 readings, anchor only), the session still arriving, its track and readings by index.
