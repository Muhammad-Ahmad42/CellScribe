import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LabelledDivider } from "./labelled-divider";

describe("LabelledDivider (A1, P57)", () => {
  it("splits two glass-line hairlines with its word, hidden from screen readers", () => {
    const { container } = render(<LabelledDivider label="or" />);
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("or").className).toContain("text-meta-inline");
    const rules = container.querySelectorAll(".bg-glass-line");
    expect(rules).toHaveLength(2);
    expect(rules[0]?.className).toContain("h-hairline");
  });
});
// Unit test of the labelled divider: two hairlines around one word, decorative.
