import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { attemptRunId } from "../mocks/run-ids";
import {
  agentRunSchema,
  rerunAcceptedSchema,
} from "../schemas/agent-run-schema";
import { auditPageSchema } from "../schemas/run-audit-schema";
import { agentRunsService, resetMockRuns } from "./agent-runs-service.mock";
import { auditService } from "./audit-service.mock";
import { emailsService, resetMockEmails } from "./emails-service.mock";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const DAILY = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const FAILED = "019a8d2c-3a4b-7c5d-9e6f-7a8b9c0d1e01";
const HELD = "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01";

describe("the mock agent runs service (F3)", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "workspace_admin" });
    startClockAt(Date.parse(clockFixtures.referenceMorning));
    resetMockEmails();
    resetMockRuns();
  });
  afterEach(() => {
    resetMockRuns();
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("F3 reads a run for every email that has one, each as the contract allows", async () => {
    const page = await emailsService.listEmails(NORTH, { limit: 200 });
    for (const item of page.data) {
      const email = await emailsService.getEmail(NORTH, item.id);
      if (!email.run_id) continue;
      const run = await agentRunsService.getRun(NORTH, email.run_id);
      expect(agentRunSchema.safeParse(run).success).toBe(true);
      expect(run.email_id).toBe(item.id);
    }
  });

  it("F3 gives the daily report its eleven steps and nine audit entries", async () => {
    const run = await agentRunsService.getRun(NORTH, attemptRunId(DAILY, 1));
    expect(run.steps).toHaveLength(11);
    expect(run.allowed_actions).toEqual([]);
    const audit = await auditService.listForRun(NORTH, run.id);
    expect(auditPageSchema.safeParse(audit).success).toBe(true);
    expect(audit.data).toHaveLength(5);
    expect(audit.total).toBe(9);
  });

  it("F3 runs an email again as a new attempt, once for one key", async () => {
    const first = attemptRunId(FAILED, 1);
    expect(
      (await agentRunsService.getRun(NORTH, first)).allowed_actions,
    ).toEqual(["rerun"]);
    const options = { idempotencyKey: "key-1", ifMatch: null };
    const accepted = await agentRunsService.rerun(NORTH, first, options);
    expect(rerunAcceptedSchema.safeParse(accepted).success).toBe(true);
    expect(accepted.attempt).toBe(2);
    const again = await agentRunsService.rerun(NORTH, first, options);
    expect(again).toEqual(accepted);
    const run = await agentRunsService.getRun(NORTH, accepted.run_id);
    expect(run.attempt).toBe(2);
    expect(run.state).toBe("classifying");
    expect(run.steps.find(({ key }) => key === "classifying")?.state).toBe(
      "running",
    );
  });

  it("F3 refuses a run again that is not allowed with 409, and a missing run with 404", async () => {
    const options = { idempotencyKey: "key-2", ifMatch: null };
    await expect(
      agentRunsService.rerun(NORTH, attemptRunId(DAILY, 1), options),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      agentRunsService.getRun(NORTH, attemptRunId(HELD, 1)),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("F3 withholds run again from a person without agent_runs.rerun, with its roles", async () => {
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "manager" });
    const run = await agentRunsService.getRun(NORTH, attemptRunId(FAILED, 1));
    expect(run.allowed_actions).toEqual([]);
    expect(run.withheld_actions[0]?.required_roles.length).toBeGreaterThan(0);
  });
});
// Tests of the mock agent runs and audit services (F3 §6): runs fit the contract, a run again makes an attempt, access is checked.
