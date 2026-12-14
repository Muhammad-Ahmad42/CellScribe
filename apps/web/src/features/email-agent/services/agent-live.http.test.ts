import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { attemptRunId } from "../mocks/run-ids";
import { agentRunsService as runsHttp } from "./agent-runs-service.http";
import { agentRunsService as runsMock } from "./agent-runs-service.mock";
import { agentSettingsService as settingsHttp } from "./agent-settings-service.http";
import { agentSettingsService as settingsMock } from "./agent-settings-service.mock";
import { emailSummaryService as summaryHttp } from "./email-summary-service.http";
import { emailSummaryService as summaryMock } from "./email-summary-service.mock";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const DAY = "2026-11-17";
const WS = `/v1/workspaces/${NORTH}`;

describe("F3 F1 J10 the live email agent services", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  beforeEach(() =>
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "workspace_admin" }),
  );
  afterEach(() => {
    adapter.restore();
    setMockControls(DEFAULT_CONTROLS);
  });

  it("F1 reads the summary of a day from /emails/summary", async () => {
    const data = await summaryMock.getSummary(NORTH, DAY);
    adapter = installFakeAdapter(() => ({ status: 200, data }));
    await expect(summaryHttp.getSummary(NORTH, DAY)).resolves.toEqual(data);
    expect(adapter.requests[0]?.url).toBe(`${WS}/emails/summary`);
    expect(adapter.requests[0]?.params).toEqual({ day: DAY });
  });

  it("F3 reads one agent run from its path", async () => {
    const data = await runsMock.getRun(NORTH, attemptRunId("019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01", 1));
    adapter = installFakeAdapter(() => ({ status: 200, data }));
    await expect(runsHttp.getRun(NORTH, data.id)).resolves.toEqual(data);
    expect(adapter.requests[0]?.url).toBe(`${WS}/agent-runs/${data.id}`);
  });

  it("F3 runs again with an Idempotency-Key and no If-Match", async () => {
    adapter = installFakeAdapter(() => ({
      status: 202,
      data: { run_id: "x" },
    }));
    await runsHttp
      .rerun(NORTH, "run-1", { idempotencyKey: "key-1", ifMatch: '"1"' })
      .catch(() => undefined);
    const [request] = adapter.requests;
    expect(request?.method).toBe("post");
    expect(request?.url).toBe(`${WS}/agent-runs/run-1/rerun`);
    expect(request?.headers.get("Idempotency-Key")).toBe("key-1");
    expect(request?.headers.has("If-Match")).toBe(false);
  });

  it("J10 reads the settings with their ETag and saves with If-Match", async () => {
    const { data } = await settingsMock.get(NORTH);
    adapter = installFakeAdapter(() => ({
      status: 200,
      data,
      headers: { ETag: '"3"' },
    }));
    await expect(settingsHttp.get(NORTH)).resolves.toEqual({
      data,
      version: '"3"',
    });
    await settingsHttp.update(
      NORTH,
      { confidence_floor_pct: 70 },
      { idempotencyKey: "key-2", ifMatch: '"3"' },
    );
    const request = adapter.requests[1];
    expect(request?.method).toBe("patch");
    expect(request?.url).toBe(`${WS}/agent-settings`);
    expect(request?.headers.get("If-Match")).toBe('"3"');
    expect(request?.headers.get("Idempotency-Key")).toBe("key-2");
  });

  it("J10 raises a defect when the settings answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { nope: 1 } }));
    await expect(settingsHttp.get(NORTH)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live agent runs, agent settings and email summary services against a fake adapter (F1, F3, J10).
