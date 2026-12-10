import type {
  SessionReading,
  SessionResult,
  SessionTest,
} from "../schemas/field-session-schema";

export const uid = (prefix: string, n: number) =>
  `${prefix}-1a2b-7c3d-8e4f-5a6b7c8d${n.toString(16).padStart(4, "0")}`;

export const HAMZA_REF = {
  id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a01",
  name: "Hamza Qureshi",
};
export const OMAR_REF = {
  id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a02",
  name: "Omar Example",
};

export const PHONE = {
  model: "Pixel 8",
  os: "Android 14",
  app_version: "1.2.0",
};
export const PLAN = {
  id: "019a9a50-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  name: "Standard test",
};

export const UNITS: Record<SessionTest, SessionResult["unit"]> = {
  download: "Mbps",
  upload: "Mbps",
  latency: "ms",
  web: "s",
};

export const TESTS: readonly SessionTest[] = [
  "download",
  "upload",
  "latency",
  "web",
];

export const reading = (
  cell: SessionReading["cell"],
  pci: number,
  rsrp: number,
  rsrq: number,
  sinr: number | null,
  band = "n78",
  rat: SessionReading["rat"] = "NR",
): SessionReading => ({
  cell,
  rat,
  pci,
  band,
  rsrp_dbm: rsrp,
  rsrq_db: rsrq,
  sinr_db: sinr,
});

type ResultSeed = {
  prefix: string;
  n: number;
  test: SessionTest;
  value: number | null;
  at: string;
  place: { lat: number; lon: number };
  pointId: string | null;
  jitter?: number;
  failed?: boolean;
};

export function resultOf(seed: ResultSeed): SessionResult {
  const { prefix, n, test, value, at, place, pointId, jitter, failed } = seed;
  return {
    id: uid(prefix, n),
    point_id: pointId,
    test,
    value,
    unit: UNITS[test],
    jitter_ms: test === "latency" && value !== null ? (jitter ?? 4) : null,
    at,
    lat: place.lat,
    lon: place.lon,
    failure: failed
      ? { code: "did_not_finish", text: "The test didn't finish" }
      : null,
  };
}

// Shared pieces of K14's fixtures: ids, the field engineers, the phone, the standard test's units and one result or reading.
