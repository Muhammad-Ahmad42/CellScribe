import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { runCommandFixtures } from "../mocks/run-commands.fixtures";
import { runListFixtures } from "../mocks/run-list.fixtures";
import { runsFixtures } from "../mocks/runs.fixtures";
import { runsService } from "./runs-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const KEY = { idempotencyKey: "019a8d10-aaaa-7bbb-8ccc-1d2e3f4a5b6c" };
const BASE = `/v1/workspaces/${WS}/runs`;

describe("the live runs service (E1, E2, E5)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("lists runs with E1's filters, the triggers joined by commas", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: runListFixtures.list,
    }));
    const filters = {
      state: "running" as const,
      trigger: ["schedule", "manual"] as const,
      day: "2026-11-17",
    };
    await expect(runsService.listRuns(WS, filters)).resolves.toEqual(
      runListFixtures.list,
    );
    expect(adapter.requests[0]?.url).toBe(BASE);
    expect(adapter.requests[0]?.params).toMatchObject({
      state: "running",
      trigger: "schedule,manual",
      day: "2026-11-17",
    });
  });

  it("starts runs with the press's key and parses the runs it made", async () => {
    adapter = installFakeAdapter(() => ({
      status: 202,
      data: runCommandFixtures.started,
    }));
    const started = await runsService.startRuns(
      WS,
      runCommandFixtures.startRequest,
      KEY,
    );
    expect(started.runs).toHaveLength(1);
    expect(adapter.requests[0]?.method).toBe("post");
    expect(adapter.requests[0]?.headers["Idempotency-Key"]).toBe(
      KEY.idempotencyKey,
    );
  });

  it.each(["cancel", "retry"] as const)(
    "posts a %s to the run's own path",
    async (act) => {
      const answer = { run: runsFixtures.running, job: { id: "1851" } };
      adapter = installFakeAdapter(() => ({ status: 202, data: answer }));
      const call =
        act === "cancel" ? runsService.cancelRun : runsService.retryRun;
      await expect(call(WS, RUN, KEY)).resolves.toEqual(answer);
      expect(adapter.requests[0]?.url).toBe(`${BASE}/${RUN}/${act}`);
    },
  );

  it("raises a defect when a list breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [{ id: 1 }] },
    }));
    await expect(runsService.listRuns(WS, {})).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live runs service with the fake adapter: the list's filters, the start's key, cancel and retry paths, a broken answer.
