import { describe, expect, it } from "vitest";

import { cleanExclude } from "./clean-exclude";

describe("E2's cells left out, from the address (security N3)", () => {
  it("keeps positive, distinct IDs in their order", () => {
    expect(cleanExclude([4107, 4233, 4107, -3, 0, 1.5])).toEqual([4107, 4233]);
  });

  it("keeps at most 5,000", () => {
    const many = Array.from({ length: 6000 }, (_, index) => index + 1);
    expect(cleanExclude(many)).toHaveLength(5000);
  });
});
// Tests E2's reading of the cells left out: repeats, zero, negative and fractional IDs dropped, and a cap of 5,000.
