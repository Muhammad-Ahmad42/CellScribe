import { describe, expect, it } from "vitest";

import { returnToCases } from "@/lib/session/mocks/sign-in.fixtures";

import { safeReturnTo } from "./return-to";

describe("A1 returnTo (06b A1, A1 §6)", () => {
  it.each(returnToCases.kept)("A1 keeps the same-origin path %s", (path) => {
    expect(safeReturnTo(path)).toBe(path);
  });

  it.each(returnToCases.dropped)("A1 drops %j for /", (path) => {
    expect(safeReturnTo(path)).toBe("/");
  });

  it("A1 opens / with no returnTo", () => {
    expect(safeReturnTo(null)).toBe("/");
    expect(safeReturnTo(undefined)).toBe("/");
  });
});
// Unit tests of A1's returnTo check (AC5): the kept paths, every way to leave the origin or loop back to sign-in, and none at all.
