import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];

const openapi = new URL("../openapi/", import.meta.url);
const read = (name: string) => readFileSync(new URL(name, openapi), "utf8");

const phoneVisit = {
  id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e04",
  day: "2026-11-18",
  due_at: "2026-11-18T11:00:00Z",
  finished_at: null,
  site: { code: "0174", lat: 24.6997, lon: 46.6623 },
  cells: [
    {
      id: 4182,
      name: "NR_0412_2",
      sector: 2,
      band: "n78",
      pci: 226,
      azimuth_deg: 120,
      lat: 24.7012,
      lon: 46.662,
      open_issue: {
        severity: "critical",
        kpi_name: "PSCell change success",
        day: "2026-11-17",
        severity_reason: "Second day below normal on a busy cell",
      },
    },
  ],
  kind: "change",
  reason: "Change validation",
  complaint: null,
  change: {
    id: "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    summary: "X2 link repaired on ring R-12",
    ticket_ref: "CR-2291",
    status: "done",
    planned_at: null,
    done_at: "2026-11-18T04:00:00Z",
    after_window_end: "2026-11-21T04:00:00Z",
    window_days: 3,
    phase: "validation",
    baseline: {
      recorded_at: "2026-11-17T12:10:00Z",
      ended_at: "2026-11-17T12:52:00Z",
      by_name: "Hamza Qureshi",
      point_count: 4,
      phone: { model: "Pixel 8", os: "Android 14" },
      server: "North region speed test",
    },
    verdict: {
      state: "waiting_for_window",
      decided_at: null,
      target: null,
      guards: null,
      field_joined: false,
      field_result: null,
    },
  },
  test_plan: { id: "019a9a50-1a2b-7c3d-8e4f-5a6b7c8d9e01", name: "Standard test" },
  tests: ["download", "upload", "latency", "web"],
  where: "points",
  point_count: 1,
  points: [
    { id: "019a9a60-1a2b-7c3d-8e4f-5a6b7c8d9e01", number: 1, label: "Point 1", lat: 24.7012, lon: 46.662, radius_m: 50 },
  ],
  route: null,
  state: "assigned",
  assignee: { id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a01", name: "Hamza Qureshi" },
  sessions: [],
  version: 2,
  allowed_actions: ["record", "finish"],
  withheld_actions: [],
} satisfies Schemas["Visit"];

const download = {
  data: [phoneVisit],
  next_cursor: null,
  total: 1,
  day: "2026-11-18",
  counts: { all: 1, not_assigned: 0, assigned: 1, in_progress: 0, done: 0 },
  removed: ["019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e03"],
  sync_cursor: "eyJhZnRlciI6IjIwMjYtMTEtMThUMDU6NDA6MDBaIn0",
  allowed_actions: [],
  withheld_actions: [],
} satisfies Schemas["VisitPage"];

const session = {
  id: "019a8e60-1a2b-7c3d-8e4f-5a6b7c8d9e04",
  visit_id: phoneVisit.id,
  plan_id: phoneVisit.test_plan.id,
  started_at: "2026-11-18T04:58:00Z",
  ended_at: "2026-11-18T05:31:00Z",
  device: { model: "Pixel 8", os: "Android 14", app_version: "1.2.0" },
  server: null,
  battery: { start_pct: 94, end_pct: null },
  nr_reporting: "anchor_only",
  points: [
    { id: "019a9a60-1a2b-7c3d-8e4f-5a6b7c8d9e05", kind: "marked", number: 2, label: "Marked point", taken_at: "2026-11-18T05:21:00Z", lat: null, lon: null, accuracy_m: null, distance_m: null },
  ],
  expected: { samples: 1240, results: 8 },
} satisfies Schemas["FieldSessionCreate"];

const noSignalSample = {
  id: "019a9aa2-1a2b-7c3d-8e4f-5a6b7c8d9e02",
  taken_at: "2026-11-18T05:39:46Z",
  lat: 24.7012,
  lon: 46.662,
  accuracy_m: 6,
  speed_mps: null,
  point_id: null,
  rat: null,
  mode: "unknown",
  serving: null,
  neighbours: [],
} satisfies Schemas["RadioSample"];

const stoppedResult = {
  id: "019a9a90-1a2b-7c3d-8e4f-5a6b7c8d9e06",
  point_id: "019a9a60-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  cycle: 1,
  test: "download",
  started_at: "2026-11-18T05:39:52Z",
  ended_at: "2026-11-18T05:39:58Z",
  value: null,
  unit: "Mbps",
  jitter_ms: null,
  state: "stopped",
  stop_reason: "signal_lost",
  server_id: null,
  lat: null,
  lon: null,
  replaced_by: null,
} satisfies Schemas["ResultUpload"];

const incomplete = {
  batch_id: "019a9aa1-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  accepted: 200,
  duplicates: 0,
  upload: {
    id: session.id,
    state: "receiving",
    samples: { expected: 1240, received: 1000 },
    results: { expected: 8, received: 0 },
  },
} satisfies Schemas["UploadAck"];

const bareDevice = {
  device_id: "019a9a30-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  person: { id: phoneVisit.assignee.id, name: "Hamza Qureshi", role: "field_engineer" },
  workspace: { id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10", name: "North region", zone: "Asia/Riyadh" },
  device_name: "Pixel 8",
  capabilities: ["field_sessions.record", "visits.read"],
  flags: ["field"],
  min_app_version: "1.0.0",
  server_time: "2026-11-18T05:40:00Z",
} satisfies Schemas["DeviceSession"];

type DownloadQuery = NonNullable<operations["listVisits"]["parameters"]["query"]>;
type PhoneHeaders = operations["finishVisit"]["parameters"]["header"];
type SamplesHeaders = operations["uploadSessionSamples"]["parameters"]["header"];

const query: DownloadQuery = { assigned_to: "me", since: "eyJhZnRlciI6IjIwMjYtMTEtMThUMDU6NDA6MDBaIn0", limit: 50 };
const finishHeaders: PhoneHeaders = { "X-App-Version": "1.2.0", "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a61" };
const sampleHeaders: SamplesHeaders = { "X-App-Version": "1.2.0", "Idempotency-Key": phoneVisit.id };
const finished: Schemas["VisitFinish"] = { finished_at: "2026-11-18T05:36:00Z" };
const speedTest: Schemas["SpeedTestServer"] = {
  name: "North region speed test",
  url: "https://speedtest.example.com",
  token: "st-fixture-pass",
  expires_at: "2026-11-19T05:40:00Z",
};

describe("the generated shapes of the phone's visits, uploads and verdict", () => {
  it("download a visit with its cells, open issue, points, change, baseline and verdict summary", () => {
    expect(download.data[0]?.cells[0]?.open_issue?.severity).toBe("critical");
    expect(download.data[0]?.change?.phase).toBe("validation");
    expect(download.data[0]?.change?.verdict?.state).toBe("waiting_for_window");
    expect(download.data[0]?.allowed_actions).toEqual(["record", "finish"]);
    expect(download.removed).toHaveLength(1);
    expect(query.assigned_to).toBe("me");
  });

  it("keep a missing figure null with its reason, never 0", () => {
    expect(stoppedResult.value).toBeNull();
    expect(stoppedResult.stop_reason).toBe("signal_lost");
    expect(noSignalSample.serving).toBeNull();
    expect(session.battery.end_pct).toBeNull();
  });

  it("mark a session incomplete until the server's counts match the phone's", () => {
    expect(incomplete.upload.state).toBe("receiving");
    expect(incomplete.upload.samples.received).toBeLessThan(incomplete.upload.samples.expected);
  });

  it("send each phone write with the app version and an Idempotency-Key", () => {
    expect(finishHeaders["Idempotency-Key"]).toHaveLength(36);
    expect(sampleHeaders["X-App-Version"]).toBe("1.2.0");
    expect(finished.finished_at.endsWith("Z")).toBe(true);
  });

  it("leave the speed-test server out of an older device session", () => {
    expect("speed_test_server" in bareDevice).toBe(false);
    expect(speedTest.expires_at > bareDevice.server_time).toBe(true);
  });
});

describe("the phone's paths in the contract", () => {
  const writes = ["visit-finish.yaml", "field-sessions.yaml", "field-session-results.yaml"];

  it("take the device token alone on every phone write, with the version and a key", () => {
    for (const name of writes) {
      const text = read(`paths/${name}`);
      expect(text, name).toContain("security: [{ deviceToken: [] }]");
      expect(text, name).toContain("parameters-admin-field.yaml#/AppVersion");
      expect(text, name).toContain("parameters.yaml#/IdempotencyKey");
      expect(text, name).toContain("#/AppTooOld");
    }
    const samples = read("paths/field-session-samples.yaml");
    expect(samples).toMatch(/^post:/m);
    expect(samples).toContain("operationId: uploadSessionSamples");
  });

  it("let a planner and the phone read visits through the same paths", () => {
    for (const name of ["visits.yaml", "visit.yaml"]) {
      const text = read(`paths/${name}`);
      expect(text, name).toContain("security: [{ session: [] }, { deviceToken: [] }]");
      expect(text, name).toContain("#/AppVersionOptional");
    }
    expect(read("paths/visits.yaml")).toContain("parameters-admin-field.yaml#/VisitSince");
    expect(read("paths/visit.yaml")).toContain("operationId: getVisit");
  });

  it("cap a batch at 200 and name its ID, so a repeat is a duplicate and never an error", () => {
    const samples = read("schemas/field-upload-batches.yaml");
    const results = read("schemas/field-upload-results.yaml");
    expect(samples).toMatch(/maxItems: 200/);
    expect(results).toMatch(/maxItems: 200/);
    expect(read("schemas/field-upload-status.yaml")).toContain("duplicates:");
  });
});
// Tests the phone's contract: its visit download, finish, session uploads, verdict summary and speed-test server.
