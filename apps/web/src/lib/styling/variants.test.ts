import { describe, expect, it } from "vitest";

import { mergeClasses, tv } from "./variants";

describe("the class merge (06 §2.1)", () => {
  it.each([
    ["text-label text-text-muted", "text-label text-text-muted"],
    ["text-label text-meta", "text-meta"],
    ["text-text text-text-muted", "text-text-muted"],
    ["px-card-inline px-4", "px-4"],
    ["h-control h-control-sm", "h-control-sm"],
    ["bg-surface-1 bg-control-fill", "bg-control-fill"],
    ["rounded-md rounded-control-sm", "rounded-control-sm"],
    ["font-medium font-semibold", "font-semibold"],
    [
      "shadow-(--shadow-card) shadow-(--shadow-panel)",
      "shadow-(--shadow-panel)",
    ],
    ["max-w-page max-w-dialog", "max-w-dialog"],
  ])("merges %s into %s", (input, output) => {
    expect(mergeClasses(input)).toBe(output);
  });

  it("lets a variant's class win over the base", () => {
    const button = tv({
      base: "h-control px-4",
      variants: { size: { sm: "h-control-sm px-3" } },
    });
    expect(button({ size: "sm" })).toBe("h-control-sm px-3");
  });
});
// Unit tests of the merge helper: classes from different token groups stay, the later of two in one group wins.
