import { describe, expect, it } from "vitest";

import { loadHealthFixtures } from "@/features/analyses/mocks/load-health.fixtures";
import { loadDaysFixtures } from "@/features/analyses/mocks/start-reads.fixtures";

import { files, health, loads } from "./seed-loads";

const unique = (values: string[]) => new Set(values).size === values.length;

describe("seed loads", () => {
  it("seed loads give F4's three files and four files for each of the 30 days", () => {
    expect(files()).toHaveLength(3 + 30 * 4);
    expect(loads()).toHaveLength(2 + 30 * 4);
    expect(unique(files().map((each) => each.id))).toBe(true);
    expect(unique(files().map((each) => each.sha256))).toBe(true);
    expect(unique(loads().map((each) => each.id))).toBe(true);
  });

  it("seed loads name the four files of 17 Nov as E4 shows them", () => {
    const names = files()
      .slice(3, 7)
      .map((each) => each.name);
    const shown = loadHealthFixtures.day17Nov.files
      .slice(0, 4)
      .map((each) => each.file_name);
    expect(names).toEqual(shown);
  });

  it("seed loads store the usable cells that give each day's score", () => {
    const score = (usable: number, expected: number) =>
      Math.floor((200 * usable + expected) / (2 * expected));
    const stored = health().map((each) => score(each.usable, each.expected));
    expect(stored).toEqual(
      loadDaysFixtures.recent.data.map((day) => day.health_score),
    );
  });
});

// Checks the seed's loaded days: counts, unique keys, E4's file names for 17 Nov and the stored health score.
