import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandMark } from "./brand-mark";

describe("BrandMark (P65; G2)", () => {
  it("shows the logo before the name", () => {
    const { container } = render(
      <BrandMark name="Sample Telecom" logoSrc="/logo.png" />,
    );
    const image = container.querySelector("img");
    expect(image).toHaveAttribute("alt", "");
    expect(image?.className).toContain("h-icon-tile");
    expect(image?.className).toContain("max-w-brand-logo");
    expect(screen.getByText("Sample Telecom")).toBeInTheDocument();
  });

  it("shows the name alone with no logo", () => {
    const { container } = render(<BrandMark name="Sample Telecom" />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Sample Telecom")).toBeInTheDocument();
  });
});
// Unit tests of the brand mark: the logo and name, and the name alone.
