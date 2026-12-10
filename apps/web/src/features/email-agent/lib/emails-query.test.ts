import { describe, expect, it } from "vitest";

import { EMAILS_QUERY, filtersOf } from "./emails-query";

describe("F2's filters in the address", () => {
  it("fall back to the default for an unknown value", () => {
    expect(EMAILS_QUERY.type.parse("bogus")).toBeNull();
    expect(EMAILS_QUERY.state.parse("bogus")).toBeNull();
    expect(EMAILS_QUERY.day.parse("yesterday")).toBeNull();
  });

  it("read a known value and a day", () => {
    expect(EMAILS_QUERY.type.parse("complaint")).toBe("complaint");
    expect(EMAILS_QUERY.state.parse("waiting")).toBe("waiting");
    expect(EMAILS_QUERY.day.parse("2026-11-18")).toBe("2026-11-18");
  });

  it("become the service's filters, a left-out filter left out", () => {
    expect(filtersOf({ type: null, state: "failed", day: null }, 50)).toEqual({
      type: undefined,
      state: "failed",
      day: undefined,
      limit: 50,
    });
  });
});
// Unit tests of F2's address filters: an unknown value falls back, a known one reads, and the service's filters follow.
