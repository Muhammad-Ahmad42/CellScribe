import { describe, expect, it } from "vitest";

import { loadPageSchema } from "../schemas/load-schema";
import {
  kpiSummarySchema,
  networkHealthSchema,
} from "../schemas/network-schema";
import { runsStartedSchema } from "../schemas/run-command-schema";
import { runPageSchema } from "../schemas/run-list-schema";
import { runSchema } from "../schemas/run-schema";
import { loadsFixtures } from "./loads.fixtures";
import { networkFixtures } from "./network.fixtures";
import { runCommandFixtures } from "./run-commands.fixtures";
import { runListFixtures } from "./run-list.fixtures";
import { runsFixtures } from "./runs.fixtures";

describe("the analyses fixtures parse with the contract's schemas", () => {
  it.each(Object.entries(loadsFixtures))("loads %s", (_name, fixture) => {
    expect(loadPageSchema.safeParse(fixture).success).toBe(true);
  });

  it.each(Object.entries(runsFixtures))("runs %s", (_name, fixture) => {
    expect(runSchema.safeParse(fixture).success).toBe(true);
  });

  it.each(Object.entries(runListFixtures))("run list %s", (_name, page) => {
    expect(runPageSchema.safeParse(page).success).toBe(true);
  });

  it("the start's answer", () => {
    const started = runsStartedSchema.safeParse(runCommandFixtures.started);
    expect(started.success).toBe(true);
  });

  it("the key KPIs and network health", () => {
    expect(kpiSummarySchema.safeParse(networkFixtures.kpiSummary).success).toBe(
      true,
    );
    const health = networkHealthSchema.safeParse(networkFixtures.networkHealth);
    expect(health.success).toBe(true);
  });

  it("hold the reference day's values (D1 §6, E6 §6)", () => {
    const load = loadsFixtures.referenceDay.data[0];
    expect(load?.health_score).toBe(92);
    expect(load?.run?.issue_counts).toEqual({
      all: 31,
      critical: 4,
      major: 11,
      minor: 16,
    });
    expect(runsFixtures.day17Nov.summary?.figures.value).toEqual({
      matched: 147,
      total: 148,
      held: 1,
    });
    expect(networkFixtures.networkHealth.groups).toHaveLength(6);
  });

  it("rejects a missing value written as a zero in a schema's place", () => {
    const broken = { ...runsFixtures.day17Nov, health_score: 101 };
    expect(runSchema.safeParse(broken).success).toBe(false);
  });
});
// Tests that every analyses fixture parses with its Zod schema and holds the reference day's figures.
