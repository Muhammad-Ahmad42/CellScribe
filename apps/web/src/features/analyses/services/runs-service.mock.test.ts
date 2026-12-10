import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { playedMockEvents } from "@/lib/realtime/mocks";

import { runCommandFixtures } from "../mocks/run-commands.fixtures";
import { resetStartedRuns, STEP_MS } from "../mocks/started-runs";
import { runsService } from "./runs-service.mock";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const key = (name: string) => ({ idempotencyKey: `key-${name}` });
const request = runCommandFixtures.startRequest;

async function startOne(name: string) {
  const { runs } = await runsService.startRuns(WS, request, key(name));
  return runs[0]?.id ?? "";
}

describe("the mock runs service (E1, E2, E5)", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetStartedRuns();
    vi.useFakeTimers();
  });
  afterEach(() => {
    resetStartedRuns();
    vi.useRealTimers();
  });

  it("lists North's runs newest first and filters them as E1 does", async () => {
    const all = await runsService.listRuns(WS, {});
    expect(all.data[0]?.state).toBe("running");
    const failed = await runsService.listRuns(WS, { state: "failed" });
    expect(failed.data.map(({ day }) => day)).toEqual(["2026-11-09"]);
    const email = await runsService.listRuns(WS, { trigger: ["email"] });
    expect(email.data).toHaveLength(1);
  });

  it("refuses a range over 31 days, a day with no load and unknown cells", async () => {
    const long = {
      ...request,
      first_day: "2026-10-01",
      last_day: "2026-11-18",
    };
    await expect(
      runsService.startRuns(WS, long, key("long")),
    ).rejects.toMatchObject({ codes: { last_day: ["range_too_long"] } });
    const unloaded = {
      ...request,
      first_day: "2026-11-19",
      last_day: "2026-11-19",
    };
    await expect(
      runsService.startRuns(WS, unloaded, key("day")),
    ).rejects.toMatchObject({ codes: { first_day: ["no_load_for_day"] } });
    const cells = {
      ...request,
      cells: { kind: "list" as const, names: ["NR_0412_2", "NR_9999_1"] },
    };
    await expect(
      runsService.startRuns(WS, cells, key("cells")),
    ).rejects.toMatchObject({
      fields: {
        "cells.names": ["These cells aren't in this workspace: NR_9999_1"],
      },
    });
  });

  it("starts one run per day, answers a replay with the same runs, and lists them first", async () => {
    const two = { ...request, first_day: "2026-11-16", last_day: "2026-11-17" };
    const first = await runsService.startRuns(WS, two, key("two"));
    const again = await runsService.startRuns(WS, two, key("two"));
    expect(first.runs.map(({ day }) => day)).toEqual([
      "2026-11-16",
      "2026-11-17",
    ]);
    expect(again).toEqual(first);
    const listed = await runsService.listRuns(WS, {});
    expect(listed.data.slice(0, 2).map(({ id }) => id)).toEqual(
      first.runs.map(({ id }) => id).reverse(),
    );
    expect(listed.data).toHaveLength(50);
    const rest = await runsService.listRuns(WS, {
      cursor: listed.next_cursor ?? "",
    });
    expect(rest.data).toHaveLength(12);
    expect(rest.next_cursor).toBeNull();
  });

  it("walks a started run through its steps, raising job.progress, until it is done", async () => {
    const id = await startOne("walk");
    const before = playedMockEvents("job.progress").length;
    expect((await runsService.getRun(WS, id)).steps[2]?.state).toBe("running");
    await vi.advanceTimersByTimeAsync(STEP_MS * 6);
    const done = await runsService.getRun(WS, id);
    expect(done.state).toBe("done");
    expect(done.summary?.issues.all).toBe(31);
    expect(playedMockEvents("job.progress").length - before).toBe(6);
  });

  it("cancels after the step in progress, the later steps not run", async () => {
    const id = await startOne("to-cancel");
    const accepted = await runsService.cancelRun(WS, id, key("cancel"));
    expect(accepted.run.state).toBe("stopping");
    await vi.advanceTimersByTimeAsync(STEP_MS);
    const cancelled = await runsService.getRun(WS, id);
    expect(cancelled.state).toBe("cancelled");
    expect(
      cancelled.steps.slice(3).every(({ state }) => state === "not_run"),
    ).toBe(true);
    await expect(
      runsService.cancelRun(WS, id, key("again")),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("fails at the third step in the runWillFail variant, and a retry walks on to done", async () => {
    setMockControls({ variants: { analyses: "runWillFail" } });
    const id = await startOne("to-fail");
    await vi.advanceTimersByTimeAsync(STEP_MS);
    const failed = await runsService.getRun(WS, id);
    expect(failed.state).toBe("failed");
    expect(failed.steps[2]?.reason?.code).toBe("attempts_exhausted");
    await runsService.retryRun(WS, id, key("retry"));
    await vi.advanceTimersByTimeAsync(STEP_MS * 6);
    expect((await runsService.getRun(WS, id)).state).toBe("done");
  });

  it("cancels the running fixture of E5's variant, and refuses to cancel a finished run", async () => {
    await expect(
      runsService.cancelRun(WS, RUN, key("done")),
    ).rejects.toMatchObject({ status: 409 });
    setMockControls({ variants: { analyses: "running" } });
    const accepted = await runsService.cancelRun(WS, RUN, key("fixture"));
    expect(accepted.run.state).toBe("stopping");
  });
});
// Tests the mock runs service: E1's filters, the start's checks and key, the step walk with its events, cancel, a failure and its retry.
