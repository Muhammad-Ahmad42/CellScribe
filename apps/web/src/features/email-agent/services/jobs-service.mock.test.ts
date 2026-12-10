import { beforeEach, describe, expect, it } from "vitest";

import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  jobRetryAcceptedSchema,
  jobsSummarySchema,
  queueJobPageSchema,
} from "../schemas/job-schema";
import { jobsService, resetMockJobs } from "./jobs-service.mock";

const status = (code: number) => expect.objectContaining({ status: code });
const key = () => ({ idempotencyKey: crypto.randomUUID() });

function controls(next: Partial<MockControls> = {}) {
  resetMockJobs();
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "engineer",
    workspaceId: NORTH.id,
    ...next,
  });
}

describe("the mock jobs service answers as the contract says", () => {
  beforeEach(() => controls());

  it("parses with the contract's schemas", async () => {
    const page = await jobsService.listJobs(NORTH.id, {});
    expect(queueJobPageSchema.safeParse(page).success).toBe(true);
    const summary = await jobsService.getSummary(NORTH.id);
    expect(jobsSummarySchema.safeParse(summary).success).toBe(true);
    const done = await jobsService.retryJob(NORTH.id, "1838", key());
    expect(jobRetryAcceptedSchema.safeParse(done).success).toBe(true);
  });

  it("orders failed, running, waiting, each oldest first", async () => {
    const { data } = await jobsService.listJobs(NORTH.id, {});
    expect(data.map((job) => job.id)).toEqual([
      ...["1838", "1842", "1843", "1841"],
      ...["1849", "1848", "1850", "1847"],
    ]);
  });

  it("filters by state and pages by cursor", async () => {
    const waiting = await jobsService.listJobs(NORTH.id, { state: "waiting" });
    expect(waiting.data).toHaveLength(4);
    const first = await jobsService.listJobs(NORTH.id, { limit: 3 });
    expect(first.next_cursor).toBe("3");
    const next = await jobsService.listJobs(NORTH.id, {
      limit: 3,
      cursor: "3",
    });
    expect(next.data[0]?.id).toBe("1841");
  });

  it("counts the queue and names the files in progress", async () => {
    const summary = await jobsService.getSummary(NORTH.id);
    expect(summary).toMatchObject({ running: 3, waiting: 4, failed: 1 });
    expect(summary.files_in_progress.map(({ name }) => name)).toEqual([
      "KPI_NR_18Nov.xlsx",
      "KPI_TA_18Nov.xlsx",
    ]);
  });

  it("moves a retried job to waiting with its attempts reset, once per key", async () => {
    const same = key();
    const first = await jobsService.retryJob(NORTH.id, "1838", same);
    expect(first.queued).toMatchObject({
      state: "waiting",
      attempts: 0,
      failure: null,
    });
    await expect(jobsService.retryJob(NORTH.id, "1838", same)).resolves.toEqual(
      first,
    );
    const summary = await jobsService.getSummary(NORTH.id);
    expect(summary).toMatchObject({ waiting: 5, failed: 0 });
  });

  it("refuses a job that is no longer failed with 409 and an unknown one with 404", async () => {
    await expect(jobsService.retryJob(NORTH.id, "1843", key())).rejects.toEqual(
      status(409),
    );
    await expect(jobsService.retryJob(NORTH.id, "9999", key())).rejects.toEqual(
      status(404),
    );
  });

  it("withholds Retry from a viewer and refuses their retry with 403", async () => {
    controls({ rolePreset: "viewer" });
    const { data } = await jobsService.listJobs(NORTH.id, { state: "failed" });
    expect(data[0]?.allowed_actions).toEqual([]);
    expect(data[0]?.withheld_actions[0]?.required_roles).toEqual([
      "Workspace admin",
      "Engineer",
    ]);
    await expect(jobsService.retryJob(NORTH.id, "1838", key())).rejects.toEqual(
      status(403),
    );
  });

  it("answers not found in a workspace that has no queue here", async () => {
    await expect(jobsService.listJobs(SOUTH.id, {})).rejects.toEqual(
      status(404),
    );
  });

  it("answers an empty page under the empty scenario and 403 without permission", async () => {
    controls({ scenario: "empty" });
    await expect(jobsService.listJobs(NORTH.id, {})).resolves.toEqual({
      data: [],
      next_cursor: null,
    });
    controls({ scenario: "no_permission" });
    await expect(jobsService.getSummary(NORTH.id)).rejects.toEqual(status(403));
  });
});
// Tests the mock jobs service against the contract's schemas: order, filter, cursor, summary, retry and its refusals by role and state.
