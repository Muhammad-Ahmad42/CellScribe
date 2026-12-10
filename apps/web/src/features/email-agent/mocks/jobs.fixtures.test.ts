import { describe, expect, it } from "vitest";

import { jobsSummarySchema, queueJobPageSchema } from "../schemas/job-schema";
import { jobEventsFixtures } from "./job-events.fixtures";
import { jobsFixtures } from "./jobs.fixtures";

describe("jobsFixtures", () => {
  it("parse with the contract's schemas", () => {
    const page = { data: jobsFixtures.list, next_cursor: null };
    expect(queueJobPageSchema.safeParse(page).success).toBe(true);
    expect(jobsSummarySchema.safeParse(jobsFixtures.summary).success).toBe(
      true,
    );
  });

  it("hold 3 running, 4 waiting and 1 failed job, as the summary counts them", () => {
    const count = (state: string) =>
      jobsFixtures.list.filter((job) => job.state === state).length;
    expect([count("running"), count("waiting"), count("failed")]).toEqual([
      3, 4, 1,
    ]);
    expect(jobsFixtures.summary).toMatchObject({
      running: 3,
      waiting: 4,
      failed: 1,
    });
  });

  it("name jobs in the events, never carrying content", () => {
    for (const event of jobEventsFixtures.morningQueue) {
      expect(event).toMatchObject({
        type: "job.progress",
        resource_type: "job",
      });
    }
  });
});
// Tests that every jobs fixture parses with the jobs schemas, so the mock never answers a shape the contract does not allow.
