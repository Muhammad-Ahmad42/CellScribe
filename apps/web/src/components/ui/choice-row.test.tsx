import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChoiceRow } from "./choice-row";

describe("ChoiceRow (P57; B4)", () => {
  it("is a link with a title, a second line, a pill and a chevron", () => {
    const { container } = render(
      <ChoiceRow
        href="#north"
        title="North region"
        description="Engineer"
        mark={<span>NR</span>}
        pill={<span>Last visited</span>}
      />,
    );
    const link = screen.getByRole("link", { name: /North region/ });
    expect(link).toHaveAttribute("href", "#north");
    expect(link).toHaveTextContent("Engineer");
    expect(link).toHaveTextContent("Last visited");
    expect(link.className).toContain("min-h-control-touch");
    expect(container.querySelector("svg")).not.toBeNull();
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("marks the current choice", () => {
    render(<ChoiceRow href="#south" title="South" current />);
    const link = screen.getByRole("link", { name: /South/ });
    expect(link).toHaveAttribute("aria-current", "true");
    expect(link.className).toContain("bg-primary-soft");
  });
});
// Unit tests of the choice row: link, parts and the current state.
