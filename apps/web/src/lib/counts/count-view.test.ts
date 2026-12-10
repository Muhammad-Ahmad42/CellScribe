import { describe, expect, it } from "vitest";

import { countViewOf, displayCount, fillCount } from "./count-view";

describe("countViewOf", () => {
  it("is pending while idle or loading, and shows nothing", () => {
    expect(countViewOf("idle", 0)).toEqual({ kind: "pending" });
    expect(countViewOf("loading", 0)).toEqual({ kind: "pending" });
  });

  it("is none when empty", () => {
    expect(countViewOf("empty", 0)).toEqual({ kind: "none" });
  });

  it("is some when ready with a number", () => {
    expect(countViewOf("ready", 3)).toEqual({ kind: "some", count: 3 });
  });

  it("is error when the load failed", () => {
    expect(countViewOf("error", 0)).toEqual({ kind: "error" });
  });
});

describe("displayCount", () => {
  it("shows 1 to 99 as digits and 99+ above", () => {
    expect(displayCount(1)).toBe("1");
    expect(displayCount(99)).toBe("99");
    expect(displayCount(100)).toBe("99+");
    expect(displayCount(120)).toBe("99+");
  });
});

describe("fillCount", () => {
  it("puts the number into the template", () => {
    expect(fillCount(", {count} waiting for you", 3)).toBe(
      ", 3 waiting for you",
    );
  });
});
// Tests the count view states, the 99+ form and the message fill.
