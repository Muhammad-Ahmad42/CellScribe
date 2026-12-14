import { describe, expect, it } from "vitest";

import { signInAddress } from "./sign-in-service.http";

describe("the live sign-in (A1, ADR 0005)", () => {
  it("starts at /auth/sign-in with no return address or hint", () => {
    expect(signInAddress("", null)).toBe("/auth/sign-in");
  });

  it("carries the return address and the typed email as a hint", () => {
    expect(signInAddress("?returnTo=%2Fw%2F1", "a@example.com")).toBe(
      "/auth/sign-in?returnTo=%2Fw%2F1&hint=a%40example.com",
    );
  });
});
// Unit test of the live sign-in's address: the return path and the email hint reach /auth/sign-in.
