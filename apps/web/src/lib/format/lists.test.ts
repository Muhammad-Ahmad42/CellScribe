import { describe, expect, it } from "vitest";

import { formatEither, inSentence } from "./lists";

describe("formatEither", () => {
  it.each([
    [["Manager"], "Manager"],
    [["Reviewer", "Manager"], "Reviewer or Manager"],
    [["Care agent", "Reviewer", "Manager"], "Care agent, Reviewer or Manager"],
  ])("reads %j as alternatives", (roles, shown) => {
    expect(formatEither(roles)).toBe(shown);
  });
});
describe("inSentence", () => {
  it.each([
    ["A manager", "a manager"],
    ["An engineer", "an engineer"],
    ["The duty manager", "the duty manager"],
    ["Care lead", "Care lead"],
    ["Ana Reyes", "Ana Reyes"],
    ["RAN optimisation", "RAN optimisation"],
  ])("puts %s into a sentence as %s", (label, shown) => {
    expect(inSentence(label)).toBe(shown);
  });
});
// Unit tests of labels put into a sentence: alternatives, and a leading article losing its capital, names keeping theirs.
