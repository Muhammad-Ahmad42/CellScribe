import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SeverityPill, type Severity } from "./severity-pill";

const words = { critical: "Critical", major: "Major", minor: "Minor" };

describe("SeverityPill (02 · S11)", () => {
  it.each([
    ["critical", "Critical", "text-critical"],
    ["major", "Major", "text-warning"],
    ["minor", "Minor", "text-neutral"],
  ] as const)(
    "shows %s as an icon and a word",
    (severity: Severity, word, tone) => {
      render(<SeverityPill severity={severity} words={words} />);
      const pill = screen.getByText(word);
      expect(pill.querySelector("svg")).not.toBeNull();
      expect(pill.className).toContain(tone);
    },
  );

  it("takes the small size and a class", () => {
    render(
      <SeverityPill
        severity="major"
        words={words}
        size="sm"
        className="ms-auto"
      />,
    );
    expect(screen.getByText("Major").className).toContain("h-pill-sm");
    expect(screen.getByText("Major").className).toContain("ms-auto");
  });
});
// Unit tests of the SeverityPill: the three severities as icon and word, the small size and a class.
