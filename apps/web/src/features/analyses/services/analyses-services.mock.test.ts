import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_SLOW_MS } from "@/lib/mock";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import type { LiveEvent } from "@/lib/realtime";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { SOUTH } from "@/lib/session/mocks/mock-directory";

import { NOTE_APPROVAL_ID, resetRunDecisions } from "../mocks/run-decisions";
import { ANALYSES_VARIANT_NAMES } from "../mocks/variants";
import { loadsService, networkService, runsService } from "./index";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";

const load = async () => (await loadsService.getLatestLoad(WS)).data[0];
const run = () => runsService.getRun(WS, RUN);

const decision = (resource_id: string, version: string): LiveEvent => ({
  type: "approval.decided",
  resource_type: "approval",
  resource_id,
  version,
});

const decided = (resource_id: string, version: string) =>
  emitMockLiveEvent(decision(resource_id, version));

describe("the mock analyses services", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetRunDecisions();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("answer the reference day by default", async () => {
    expect((await load())?.day).toBe("2026-11-17");
    expect((await run()).state).toBe("done");
  });

  it("answer the empty, partial and stale shapes", async () => {
    setMockControls({ scenario: "empty" });
    expect(await load()).toBeUndefined();
    expect((await run()).summary?.issues.all).toBe(0);
    setMockControls({ scenario: "partial" });
    expect((await run()).partial?.files_loaded).toBe(3);
    setMockControls({ scenario: "stale" });
    expect((await load())?.stale?.last_file_at).toBe("2026-11-17T03:12:00Z");
  });

  it("follow their variants", async () => {
    setMockControls({ variants: { analyses: "running" } });
    expect((await run()).state).toBe("running");
    setMockControls({ variants: { analyses: "checking" } });
    expect(await load()).toMatchObject({ state: "checking", run: null });
    setMockControls({ variants: { analyses: "notScored" } });
    expect((await load())?.health_score).toBeNull();
    const days = (await networkService.getNetworkHealth(WS)).groups.flatMap(
      (group) => group.days,
    );
    expect(days.filter((day) => day.level === null)).toHaveLength(1);
    setMockControls({ variants: { analyses: "notFound" } });
    await expect(run()).rejects.toMatchObject({ kind: "not_found" });
  });

  it("answer every variant the switcher lists", async () => {
    const answers = async () =>
      JSON.stringify(await Promise.allSettled([load(), run()]));
    const usual = await answers();
    const elsewhere = new Set([
      "runWillFail",
      "noGroups",
      "uploadDropped",
      "fileWillFail",
      "fileInfected",
      "scannerDown",
      "startFails",
      "startTimesOut",
      "startRateLimited",
      "belowThreshold",
      "notAnalysed",
      "lateFiles",
      "cellsNone",
      "cellsFail",
    ]);
    const read = ANALYSES_VARIANT_NAMES.filter((name) => !elsewhere.has(name));
    for (const variant of read) {
      setMockControls({ variants: { analyses: variant } });
      expect(await answers(), variant).not.toBe(usual);
    }
  });

  it("move the run's notes when the note that waits for you is decided, and back with the controls", async () => {
    decided("019a8d13-5b6c-7d7e-8f80-a1b2c3d4e5f5", "approved");
    expect((await run()).summary?.notes.value?.waiting).toBe(6);
    decided(NOTE_APPROVAL_ID, "approved");
    expect((await run()).summary?.notes.value).toEqual({
      waiting: 5,
      for_you: 0,
      for_others: 5,
      approved: 10,
    });
    setMockControls({ rolePreset: "reviewer" });
    expect((await run()).summary?.notes.value?.waiting).toBe(6);
  });

  it("replay a decision made before the runs mock loaded", async () => {
    vi.resetModules();
    const bus = await import("@/lib/realtime/mocks");
    bus.emitMockLiveEvent(decision(NOTE_APPROVAL_ID, "approved"));
    const later = await import("./index");
    const { summary } = await later.runsService.getRun(WS, RUN);
    expect(summary?.notes.value).toMatchObject({ waiting: 5, for_you: 0 });
  });

  it("show no North figure in another workspace, the shaped scenarios included", async () => {
    const gone = { kind: "not_found", status: 404 };
    for (const scenario of ["default", "empty", "partial", "stale"] as const) {
      setMockControls({ scenario });
      for (const ask of [
        () => runsService.getRun(SOUTH.id, RUN),
        () => networkService.getKpiSummary(SOUTH.id),
        () => networkService.getNetworkHealth(SOUTH.id),
        () => runsService.getRun(WS, "another-run"),
      ]) {
        await expect(ask()).rejects.toMatchObject(gone);
      }
      expect((await loadsService.getLatestLoad(SOUTH.id)).data).toEqual([]);
    }
  });

  it("open the newer analysis of a superseded run as done", async () => {
    setMockControls({ variants: { analyses: "superseded" } });
    const newer = (await run()).superseded_by ?? "";
    expect(await runsService.getRun(WS, newer)).toMatchObject({
      id: newer,
      state: "done",
      superseded_by: null,
    });
  });

  it("fail as unavailable or forbidden", async () => {
    setMockControls({ scenario: "error" });
    await expect(networkService.getKpiSummary(WS)).rejects.toMatchObject({
      kind: "unavailable",
    });
    setMockControls({ scenario: "no_permission" });
    await expect(run()).rejects.toMatchObject({ kind: "permission" });
  });

  it("answer after a delay in the slow scenario", async () => {
    vi.useFakeTimers();
    setMockControls({ scenario: "slow" });
    const answer = load();
    await vi.advanceTimersByTimeAsync(MOCK_SLOW_MS);
    await expect(answer).resolves.toMatchObject({ day: "2026-11-17" });
  });
});
// Tests the mock analyses services: every scenario and variant, a decided note, other workspaces and runs, failures, the slow scenario.
