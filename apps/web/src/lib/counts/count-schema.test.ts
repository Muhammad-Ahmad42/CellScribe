import type { components } from "@cellscribe/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";

import { type Count, countSchema } from "./count-schema";

describe("countSchema (the contract's Count)", () => {
  it("has the same type as the generated Count, both ways", () => {
    expectTypeOf<Count>().toEqualTypeOf<components["schemas"]["Count"]>();
  });

  it("accepts zero and whole numbers", () => {
    expect(countSchema.safeParse({ count: 0 }).success).toBe(true);
    expect(countSchema.safeParse({ count: 120 }).success).toBe(true);
  });

  it("refuses a negative, a fraction, a string and a missing count", () => {
    expect(countSchema.safeParse({ count: -1 }).success).toBe(false);
    expect(countSchema.safeParse({ count: 1.5 }).success).toBe(false);
    expect(countSchema.safeParse({ count: "3" }).success).toBe(false);
    expect(countSchema.safeParse({}).success).toBe(false);
  });
});
// Tests the shared count schema, with a type-level check against the generated contract type.
