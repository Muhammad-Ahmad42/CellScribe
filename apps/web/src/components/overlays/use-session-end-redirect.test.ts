import { describe, expect, it } from "vitest";

import { returnToOf } from "./use-session-end-redirect";

describe("O14 · returnTo", () => {
  it("O14 keeps the path and its query", () => {
    expect(returnToOf("/w/abc/approvals", "?tab=mine")).toBe(
      "/w/abc/approvals?tab=mine",
    );
    expect(returnToOf("/w/abc/approvals", "")).toBe("/w/abc/approvals");
    expect(returnToOf("/w/abc/approvals", "?")).toBe("/w/abc/approvals");
  });

  it("O14 never keeps the hash", () => {
    expect(returnToOf("/w/abc/issues/1", "?figure=2#note")).toBe(
      "/w/abc/issues/1?figure=2",
    );
  });

  it("O14 keeps only a same-origin path", () => {
    expect(returnToOf("//evil.example/x", "?a=1")).toBe("/?a=1");
    expect(returnToOf("/\\evil.example", "")).toBe("/");
    expect(returnToOf("https://evil.example", "")).toBe("/");
    expect(returnToOf("", "")).toBe("/");
  });
});
// Tests O14's returnTo: the path with its query, never the hash, and only a path on this origin.
