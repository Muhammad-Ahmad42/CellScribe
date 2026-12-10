import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Logo } from "./logo";

describe("Logo (05 §9; C1 rail, A1)", () => {
  it("is decorative by default, the small square with the bars at 16", () => {
    const { container } = render(<Logo />);
    const square = container.firstElementChild;
    expect(square).toHaveAttribute("aria-hidden", "true");
    expect(square?.className).toContain("size-logo-sm");
    expect(square?.className).toContain("rounded-logo-sm");
    expect(container.querySelectorAll("path")).toHaveLength(3);
    expect(container.querySelector("svg")?.getAttribute("class")).toContain(
      "size-icon",
    );
  });

  it("draws the large sign-in square with its glow and the bars at 24", () => {
    const { container } = render(<Logo size="lg" />);
    expect(container.firstElementChild?.className).toContain(
      "shadow-(--shadow-logo-lg)",
    );
    expect(container.querySelector("svg")?.getAttribute("class")).toContain(
      "size-icon-xl",
    );
  });

  it("names itself when given a label", () => {
    render(<Logo label="CellScribe" />);
    expect(screen.getByRole("img", { name: "CellScribe" })).toBeInTheDocument();
  });
});
// Unit tests of the logo: decorative or named, and its two sizes.
