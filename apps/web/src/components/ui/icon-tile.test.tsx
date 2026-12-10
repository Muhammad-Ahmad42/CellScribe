import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { mailGlyph } from "@/components/ui/icons";

import { IconTile } from "./icon-tile";

describe("IconTile", () => {
  it("is decorative without a label", () => {
    const { container } = render(<IconTile icon={mailGlyph} />);
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(container.firstElementChild?.className).toContain("size-icon-tile");
  });

  it("names the kind when labelled", () => {
    render(<IconTile icon={mailGlyph} label="Report" />);
    expect(screen.getByRole("img", { name: "Report" })).toBeInTheDocument();
  });
});
// Unit tests of the IconTile: decorative and labelled.
