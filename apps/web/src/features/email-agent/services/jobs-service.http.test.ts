import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { jobsFixtures } from "../mocks/jobs.fixtures";
import { jobsService } from "./jobs-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const KEY = { idempotencyKey: "019a8d10-aaaa-7bbb-8ccc-1d2e3f4a5b6c" };
const BASE = `/v1/workspaces/${WS}/jobs`;

describe("the live jobs service (F4)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("lists jobs with the state, cursor and limit", async () => {
    const page = { data: jobsFixtures.list, next_cursor: null };
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    await expect(
      jobsService.listJobs(WS, { state: "failed", cursor: "50", limit: 50 }),
    ).resolves.toEqual(page);
    expect(adapter.requests[0]?.url).toBe(BASE);
    expect(adapter.requests[0]?.params).toMatchObject({
      state: "failed",
      cursor: "50",
      limit: 50,
    });
  });

  it("reads the summary from its own path", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: jobsFixtures.summary,
    }));
    await expect(jobsService.getSummary(WS)).resolves.toEqual(
      jobsFixtures.summary,
    );
    expect(adapter.requests[0]?.url).toBe(`${BASE}/summary`);
  });

  it("posts a retry to the job's own path with the press's key and no If-Match", async () => {
    const queued = {
      ...jobsFixtures.list[0]!,
      state: "waiting" as const,
      attempts: 0,
    };
    adapter = installFakeAdapter(() => ({
      status: 202,
      data: {
        queued: { ...queued, failure: null, failed_at: null },
        job: { id: "1838" },
      },
    }));
    await jobsService.retryJob(WS, "1838", KEY);
    const request = adapter.requests[0];
    expect(request?.method).toBe("post");
    expect(request?.url).toBe(`${BASE}/1838/retry`);
    expect(request?.headers["Idempotency-Key"]).toBe(KEY.idempotencyKey);
    expect(request?.headers["If-Match"]).toBeUndefined();
  });

  it("refuses an answer that breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [{ id: 1 }] },
    }));
    await expect(jobsService.listJobs(WS, {})).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live jobs service on a fake adapter: its paths, query, headers and the Zod parse of each answer.
