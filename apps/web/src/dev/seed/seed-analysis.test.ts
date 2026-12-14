import { describe, expect, it } from "vitest";

import { JOB_RUN_ID } from "@/features/email-agent/mocks/jobs.fixtures";

import { runLoads, runPage, runs, runSteps } from "./seed-analysis";
import { loads } from "./seed-loads";

describe("seed analysis", () => {
  it("seed analysis keeps the runs on loaded days and F4's run", () => {
    const days = new Set(loads().map((each) => each.first_day));
    const kept = runs().filter((each) => each.id !== JOB_RUN_ID);
    expect(kept.every((each) => days.has(each.day))).toBe(true);
    expect(runs().some((each) => each.id === JOB_RUN_ID)).toBe(true);
    expect(runPage().data.length).toBeGreaterThan(runs().length - 1);
  });

  it("seed analysis gives each run eight steps and links only loads of its day", () => {
    expect(runSteps()).toHaveLength(8 * runs().length);
    const dayOf = new Map(loads().map((each) => [each.id, each.first_day]));
    const runDay = new Map(runs().map((each) => [each.id, each.day]));
    expect(
      runLoads().every((each) => dayOf.get(each.load) === runDay.get(each.run)),
    ).toBe(true);
  });

  it("seed analysis puts F4's run on rank by impact", () => {
    const steps = runSteps().filter((each) => each.run === JOB_RUN_ID);
    expect(steps.find((each) => each.state === "running")?.key).toBe(
      "rank_impact",
    );
  });
});

// Checks the seeded runs: loaded days, eight steps each, links by day and F4's run on its step.
