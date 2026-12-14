import { openDb, resetMemoryDb, writeMeta } from "@/lib/db";
import { ProblemError } from "@/lib/http/problem";

import { addToOutbox, outboxCounts } from "../outbox";
import * as api from "../services/field-sync.http";
import * as network from "../services/network.device";
import * as notify from "../services/notify.device";
import { backoffSeconds } from "./backoff";
import { configureSyncEngine } from "./context";
import { readQueueView } from "./queue-view";
import { runSyncOnce, WIFI_ONLY_KEY } from "./run-sync";

jest.mock("../services/field-sync.http", () => ({
  createSession: jest.fn(),
  sendBatch: jest.fn(),
  finishVisit: jest.fn(),
  listAssignedVisits: jest.fn(),
}));
jest.mock("../services/network.device", () => ({
  readConnection: jest.fn(),
  onConnectionChange: jest.fn(),
}));
jest.mock("../services/notify.device", () => ({
  noticeVisitsAssigned: jest.fn(),
}));

const mockedApi = jest.mocked(api);
const mockedNetwork = jest.mocked(network);
const mockedNotify = jest.mocked(notify);

const SESSION = "019a0000-0000-7000-8000-000000000001";
const BOTH = { download: true, uploads: true };
const RESULT = {
  point_id: "p1",
  kind: "download",
  ended_at: "2026-11-18T05:10:00Z",
  value: 212,
  jitter_ms: null,
  state: "done",
  stop_reason: null,
};

async function seedSession(samples: number, results: number) {
  const repos = await openDb();
  await repos.sessions.put({
    id: SESSION,
    visit_id: "v1",
    state: "saved",
    started_at: "2026-11-18T05:00:00Z",
    stopped_at: "2026-11-18T05:30:00Z",
    synced_at: null,
    data: { id: SESSION, state: "saved" },
  });
  for (let index = 0; index < samples; index += 1)
    await repos.samples.put({
      id: `s${String(index).padStart(4, "0")}`,
      session_id: SESSION,
      taken_at: "t",
      data: { rsrp: -90 },
    });
  for (let index = 0; index < results; index += 1)
    await repos.results.put({
      id: `r${index}`,
      session_id: SESSION,
      point_id: "p1",
      data: { ...RESULT, id: `r${index}` },
    });
  return addToOutbox({
    kind: "session",
    session_id: SESSION,
    visit_id: "v1",
    label: "0412",
    plan_name: "Standard test",
  });
}

const COUNT = { expected: 0, received: 0 };
const ack = (batch_id: string, accepted: number) => ({
  batch_id,
  accepted,
  duplicates: 0,
  upload: { id: SESSION, samples: COUNT, results: COUNT },
});
const page = (data: { id: string }[], sync_cursor: string | null) => ({
  data,
  next_cursor: null,
  removed: [],
  sync_cursor,
});

const ackAll = () =>
  mockedApi.sendBatch.mockImplementation(async (_ws, _id, _kind, batch) =>
    ack(batch.batch_id, batch.items.length),
  );

beforeEach(() => {
  resetMemoryDb();
  jest.resetAllMocks();
  configureSyncEngine({
    workspaceId: () => "ws1",
    now: () => new Date("2026-11-18T06:00:00Z"),
    random: () => 0.5,
  });
  mockedNetwork.readConnection.mockResolvedValue("wifi");
  mockedApi.listAssignedVisits.mockResolvedValue(page([], null));
  mockedApi.createSession.mockResolvedValue(undefined);
  mockedNotify.noticeVisitsAssigned.mockResolvedValue(0);
});

describe("the sync engine (7.3, K8)", () => {
  it("adds a session to the outbox once and counts it", async () => {
    await seedSession(1, 0);
    await seedSession(1, 0);
    expect(await outboxCounts()).toEqual({ waiting: 1, failed: 0 });
  });

  it("uploads the session, then samples in batches of 200, then results", async () => {
    await seedSession(450, 2);
    ackAll();
    const report = await runSyncOnce(BOTH);
    expect(report.problem).toBeNull();
    expect(mockedApi.createSession).toHaveBeenCalledWith(
      "ws1",
      expect.objectContaining({
        id: SESSION,
        expected: { samples: 450, results: 2 },
      }),
    );
    const kinds = mockedApi.sendBatch.mock.calls.map((call) => [
      call[2],
      call[3].items.length,
    ]);
    expect(kinds).toEqual([
      ["samples", 200],
      ["samples", 200],
      ["samples", 50],
      ["results", 2],
    ]);
    expect(await outboxCounts()).toEqual({ waiting: 0, failed: 0 });
    expect((await (await openDb()).sessions.get(SESSION))?.state).toBe(
      "synced",
    );
  });

  it("backs off when the server's count doesn't match and keeps the progress", async () => {
    await seedSession(250, 0);
    mockedApi.sendBatch
      .mockResolvedValueOnce(ack("s0000", 200))
      .mockResolvedValueOnce(ack("s0200", 49));
    await runSyncOnce(BOTH);
    const [item] = await (await openDb()).outbox.where("state", "queued");
    expect(item?.samples_sent).toBe(200);
    expect(item?.attempts).toBe(1);
    expect(item?.next_try_at).toBe("2026-11-18T06:00:30.000Z");
  });

  it("marks a refused batch failed with its range for K8", async () => {
    await seedSession(10, 0);
    mockedApi.sendBatch.mockRejectedValue(
      new ProblemError({
        type: "/problems/invalid",
        title: "Bad sample",
        status: 422,
        trace_id: "abc",
      }),
    );
    await runSyncOnce(BOTH);
    const queue = await readQueueView();
    expect(queue.failed[0]).toEqual(
      expect.objectContaining({
        kind: "samples",
        range: { from: 1, to: 10 },
        status: 422,
        detail: "Bad sample",
      }),
    );
  });

  it("stops on 401 and leaves the item queued", async () => {
    await seedSession(1, 0);
    mockedApi.createSession.mockRejectedValue(
      new ProblemError({
        type: "/problems/device-revoked",
        title: "Removed",
        status: 401,
      }),
    );
    const report = await runSyncOnce(BOTH);
    expect(report.problem?.status).toBe(401);
    expect(await outboxCounts()).toEqual({ waiting: 1, failed: 0 });
  });

  it("says offline without a connection and uploads nothing", async () => {
    await seedSession(1, 0);
    mockedNetwork.readConnection.mockResolvedValue("none");
    const report = await runSyncOnce(BOTH);
    expect(report.problem?.type).toBe("/problems/offline");
    expect(mockedApi.createSession).not.toHaveBeenCalled();
  });

  it("holds uploads for Wi-Fi but still downloads visits", async () => {
    await seedSession(1, 0);
    await writeMeta(await openDb(), WIFI_ONLY_KEY, "true");
    mockedNetwork.readConnection.mockResolvedValue("cellular");
    await runSyncOnce(BOTH);
    expect(mockedApi.listAssignedVisits).toHaveBeenCalled();
    expect(mockedApi.createSession).not.toHaveBeenCalled();
  });

  it("downloads visits and announces new ones after the first download", async () => {
    const visit = {
      id: "v9",
      state: "assigned",
      reason: "Open issue",
      site: { code: "0415" },
    };
    mockedApi.listAssignedVisits.mockResolvedValue(page([visit], "c1"));
    await runSyncOnce({ download: true, uploads: false });
    expect(mockedNotify.noticeVisitsAssigned).not.toHaveBeenCalled();
    mockedApi.listAssignedVisits.mockResolvedValueOnce(
      page([{ ...visit, id: "v10" }], "c2"),
    );
    await runSyncOnce({ download: true, uploads: false });
    expect(mockedApi.listAssignedVisits).toHaveBeenLastCalledWith(
      "ws1",
      "c1",
      null,
    );
    expect(mockedNotify.noticeVisitsAssigned).toHaveBeenCalledWith([
      { id: "v10", site: "0415", reason: "Open issue" },
    ]);
    expect(await (await openDb()).visits.all()).toHaveLength(2);
  });

  it("follows the backoff steps with 20 % jitter", () => {
    expect(backoffSeconds(1, 0.5)).toBe(30);
    expect(backoffSeconds(2, 1)).toBe(144);
    expect(backoffSeconds(9, 0)).toBe(2880);
  });
});
// Tests the sync engine on the memory store: the outbox, batches of 200, count checks, failures, stops, Wi-Fi only, downloads and backoff.
