import { describe, expect, it } from "vitest";

import { issuePageSchema } from "../schemas/issue-row-schema";
import { issueSchema } from "../schemas/issue-schema";
import { notePageSchema, noteSchema } from "../schemas/note-schema";
import {
  cellSeriesSchema,
  episodePageSchema,
} from "../schemas/episode-series-schemas";
import { issuePagesFixtures } from "./issue-pages.fixtures";
import { issuesFixtures } from "./issues.fixtures";
import { notesFixtures } from "./notes.fixtures";
import { episodesFixtures, seriesFixtures } from "./series-episodes.fixtures";

const ISSUES = [
  "nr04122",
  "nr04122Mvp",
  "notEnoughData",
  "minor",
  "onItsOwn",
  "partial",
  "stale",
  "superseded",
] as const;

describe("worklist fixtures parse with the contract's shapes", () => {
  it.each(ISSUES)("issue %s", (name) => {
    expect(issueSchema.safeParse(issuesFixtures[name]).success).toBe(true);
  });

  it.each(Object.keys(issuePagesFixtures))("issue page %s", (name) => {
    const page = issuePagesFixtures[name as keyof typeof issuePagesFixtures];
    expect(issuePageSchema.safeParse(page).success).toBe(true);
  });

  it.each(Object.entries(notesFixtures))("note %s", (_, fixture) => {
    const schema = "data" in fixture ? notePageSchema : noteSchema;
    expect(schema.safeParse(fixture).success).toBe(true);
  });

  it("series and episodes", () => {
    for (const series of Object.values(seriesFixtures)) {
      expect(cellSeriesSchema.safeParse(series).success).toBe(true);
    }
    for (const page of Object.values(episodesFixtures)) {
      expect(episodePageSchema.safeParse(page).success).toBe(true);
    }
  });

  it("D1's five are the run's top issues in rank order, one per episode (D1 AC9)", () => {
    const top = issuePagesFixtures.topFive.data;
    expect(top.map((row) => [row.cell_name, row.rank])).toEqual([
      ["NR_0412_2", 1],
      ["NR_0291_3", 5],
      ["NR_0388_1", 6],
      ["NR_0107_2", 7],
      ["NR_0614_3", 8],
    ]);
    const skipped = issuePagesFixtures.run17Nov.data
      .filter((row) => row.rank < 8 && !top.some(({ id }) => id === row.id))
      .map((row) => row.episode_name);
    expect(skipped).toEqual(["R-12", "R-12", "R-12"]);
  });

  it("D1's sparklines end on their row's value", () => {
    for (const row of issuePagesFixtures.topFive.data) {
      expect(row.trend.values).toHaveLength(14);
      expect(row.trend.values.at(-1)).toBe(row.value);
      expect(row.normal).toBeGreaterThan(row.trend.band?.low ?? Infinity);
      expect(row.normal).toBeLessThan(row.trend.band?.high ?? -Infinity);
    }
  });

  it("E6's run ranks its 31 issues and counts them by severity", () => {
    const run = issuePagesFixtures.run17Nov;
    expect(run.data).toHaveLength(31);
    expect(run.data.map((row) => row.rank)).toEqual(
      Array.from({ length: 31 }, (_, i) => i + 1),
    );
    expect(run.counts).toEqual({ all: 31, critical: 4, major: 11, minor: 16 });
    expect(run.data[0]?.id).toBe(issuesFixtures.nr04122.id);
  });
});
// Unit tests of the worklist fixtures: each parses with its Zod shape, Home's five are one per episode by rank, the run holds 31 issues.
