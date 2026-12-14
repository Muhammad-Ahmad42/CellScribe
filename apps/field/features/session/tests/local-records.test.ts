import { openDb, resetMemoryDb } from "@/lib/db";

import type { TestResult } from "../schemas/results";
import * as results from "../services/result-record.local";
import * as sessions from "../services/session-record.local";

jest.mock("@/lib/sync/services/network.device", () => ({
  readConnection: jest.fn(async () => "wifi"),
}));
jest.mock("@/lib/sync/engine-api", () => ({
  uploadNow: jest.fn(async () => undefined),
}));

const NOW = "2026-11-18T05:00:00Z";

const result = (id: string): TestResult => ({
  id,
  point_id: "p1",
  kind: "download",
  ended_at: NOW,
  value: 212,
  jitter_ms: null,
  state: "done",
  stop_reason: null,
  radio: null,
  replaced: false,
});

beforeEach(async () => {
  resetMemoryDb();
  await (
    await openDb()
  ).visits.put({
    id: "v1",
    state: "assigned",
    downloaded_at: NOW,
    data: {
      id: "v1",
      site: { code: "0412" },
      cells: [],
      plan: {
        name: "Standard test",
        mode: "points",
        tests: ["download"],
        points: [{ id: "p1", number: 1 }],
      },
    },
  });
});

describe("K5 and K6 on the encrypted store (7.3)", () => {
  it("records a session, its samples and a marked point", async () => {
    const session = await sessions.startSession("v1", NOW);
    expect(session.id).toMatch(/^[0-9a-f-]{36}$/);
    sessions.addSample(session.id, { rsrp: -90 });
    sessions.addSample(session.id, { rsrp: -91 });
    await sessions.settledSamples();
    const marked = await sessions.markPoint(session.id, {
      now: NOW,
      cell: "NR_0412_2",
      rsrp: -90,
    });
    expect(marked).toEqual(expect.objectContaining({ samples: 2, marked: 1 }));
    expect(await (await openDb()).samples.count("session_id", session.id)).toBe(
      2,
    );
  });

  it("keeps the newest result and marks the earlier one replaced", async () => {
    const session = await sessions.startSession("v1", NOW);
    await results.saveResult(session.id, result("r1"));
    await results.saveResult(session.id, result("r2"));
    const kept = await results.readResults(session.id);
    expect(kept.map((entry) => [entry.id, entry.replaced])).toEqual([
      ["r1", true],
      ["r2", false],
    ]);
  });

  it("saves a session with the visit's facts", async () => {
    const session = await sessions.startSession("v1", NOW);
    await results.saveResult(session.id, result("r1"));
    const saved = await results.saveSession(session.id, NOW);
    expect(saved.session.state).toBe("saved");
    expect(saved).toEqual(
      expect.objectContaining({
        site_code: "0412",
        plan_name: "Standard test",
      }),
    );
    expect(saved.points[0]?.results).toHaveLength(1);
  });
});
// Tests K5 and K6's live records on the memory store: a session with samples and points, replaced results, and the saved result.
