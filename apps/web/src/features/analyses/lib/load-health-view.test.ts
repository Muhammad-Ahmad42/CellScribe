import { describe, expect, it } from "vitest";

import { healthWords } from "../mocks/load-health-test-kit";
import { loadHealthFixtures } from "../mocks/load-health.fixtures";
import { loadHealthSchema } from "../schemas/load-health-schema";
import { cellsExpectedOf, metaOf } from "./load-health-view";

const noList = {
  ...loadHealthFixtures.day17Nov,
  cells: { expected: null, reported: 0 },
};

describe("E4's cells expected (the contract's nullable `cells.expected`)", () => {
  it("is the count the load names when the workspace has a cell list", () => {
    expect(cellsExpectedOf(loadHealthFixtures.day17Nov)).toBe(956);
    expect(metaOf(loadHealthFixtures.day17Nov, healthWords)).toContain(
      "944 of 956 cells reported",
    );
  });

  it("falls back to the cells reported while the workspace has no cell list", () => {
    expect(cellsExpectedOf(noList)).toBe(0);
    expect(metaOf(noList, healthWords)).toContain("0 of 0 cells reported");
  });

  it("parses a load whose cells expected is null", () => {
    expect(loadHealthSchema.safeParse(noList).success).toBe(true);
  });
});
// Tests E4's meta line and Zod read of a load whose expected cells are null.
