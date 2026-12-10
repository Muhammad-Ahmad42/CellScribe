import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { playedMockEvents } from "@/lib/realtime/mocks";

import { FILE_STEP_MS, resetReceivedFiles } from "../mocks/received-files";
import {
  filesService,
  PROGRESS_TICK_MS,
  resetMockUploads,
} from "./files-service.mock";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const SOUTH = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";
const fileNamed = (name: string) =>
  new File(["kpi"], name, { type: "text/csv" });

async function send(
  name: string,
  key = name,
  onProgress?: (n: number) => void,
) {
  const sending = filesService.uploadFile(WS, fileNamed(name), {
    idempotencyKey: key,
    onProgress,
  });
  sending.catch(() => undefined);
  await vi.advanceTimersByTimeAsync(PROGRESS_TICK_MS * 5);
  return sending;
}

async function walk(fileId: string) {
  await vi.advanceTimersByTimeAsync(FILE_STEP_MS * 6);
  return filesService.getFile(WS, fileId);
}

describe("the mock files service (E3, O11)", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "engineer" });
    vi.useFakeTimers();
  });
  afterEach(() => {
    resetReceivedFiles();
    resetMockUploads();
    vi.useRealTimers();
  });

  it("E3 plays a file's progress, then walks its steps to Loaded with its health", async () => {
    const seen: number[] = [];
    const answer = await send("KPI_NR_17Nov.xlsx", "a", (percent) =>
      seen.push(percent),
    );
    expect(seen).toEqual([20, 40, 64, 80, 100]);
    if (answer.outcome !== "accepted") throw new Error("not accepted");
    expect(answer.file.step).toBe("waiting_for_scan");
    const loaded = await walk(answer.file.id);
    expect(loaded).toMatchObject({
      state: "loaded",
      health_score: 92,
      step: null,
    });
    const events = playedMockEvents("job.progress").filter(
      (event) => event.resource_id === answer.file.id,
    );
    expect(events.length).toBeGreaterThanOrEqual(5);
  });

  it("E3 answers a 16Nov file as a duplicate naming the earlier load", async () => {
    const answer = await send("KPI_NR_16Nov.xlsx");
    expect(answer).toMatchObject({
      outcome: "duplicate",
      existing: {
        name: "KPI_NR_16Nov.xlsx",
        loaded_at: "2026-11-16T03:12:00Z",
      },
    });
  });

  it.each([
    ["KPI_NR_17Nov-bad-rows.xlsx", "rows_rejected", "failed"],
    ["KPI_NR_17Nov-unknown-format.csv", "format_not_recognised", "failed"],
  ])("E3 ends %s with %s", async (name, code, state) => {
    const answer = await send(name);
    if (answer.outcome !== "accepted") throw new Error("not accepted");
    const ended = await walk(answer.file.id);
    expect(ended).toMatchObject({ state, reason: { code } });
  });

  it("E3 gives a replayed key its first answer, so a file is never loaded twice", async () => {
    const first = await send("KPI_NR_17Nov.xlsx", "same");
    const again = await send("KPI_NR_17Nov.xlsx", "same");
    expect(again).toEqual(first);
  });

  it("E3 drops the connection once under uploadDropped, then the retry goes through", async () => {
    setMockControls({ variants: { analyses: "uploadDropped" } });
    const dropping = send("KPI_NR_17Nov.xlsx", "drop");
    await expect(dropping).rejects.toMatchObject({
      kind: "unavailable",
      cause: "network",
    });
    await expect(send("KPI_NR_17Nov.xlsx", "drop")).resolves.toMatchObject({
      outcome: "accepted",
    });
  });

  it("O11 keeps an infected file out of the load", async () => {
    setMockControls({ variants: { analyses: "fileInfected" } });
    const answer = await send("KPI_NR_17Nov.xlsx");
    if (answer.outcome !== "accepted") throw new Error("not accepted");
    expect(await walk(answer.file.id)).toMatchObject({ state: "infected" });
  });

  it("E3 refuses another workspace with a not found", async () => {
    const sending = filesService.uploadFile(SOUTH, fileNamed("a.csv"), {
      idempotencyKey: "south",
    });
    await expect(sending).rejects.toMatchObject({ kind: "not_found" });
  });
});
// Tests the mock files service: progress, the walk to each final state, the duplicate, replays, a dropped connection and malware.
