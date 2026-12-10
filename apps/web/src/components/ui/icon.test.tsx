import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import * as glyphs from "@/components/ui/icons";
import {
  checkGlyph,
  externalLinkGlyph,
  houseGlyph,
  searchXGlyph,
  statusMinorGlyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";

import { Icon } from "./icon";

describe("Icon (05 §9)", () => {
  it("draws a Phosphor icon filled, in the text colour", () => {
    const { container } = render(<Icon glyph={checkGlyph} />);
    expect(container.querySelector("svg")).toHaveAttribute(
      "fill",
      "currentColor",
    );
  });

  it("draws the search-miss icon A9 uses", () => {
    const { container } = render(<Icon glyph={searchXGlyph} />);
    expect(container.querySelector("svg")).toHaveAttribute(
      "data-glyph",
      "magnifying-glass-minus",
    );
  });

  it("draws the icon O4's outside links end with", () => {
    const { container } = render(<Icon glyph={externalLinkGlyph} />);
    expect(container.querySelector("svg")).toHaveAttribute(
      "data-glyph",
      "arrow-square-out",
    );
  });

  it("draws an export icon from its own shapes, filled where the board fills it", () => {
    const { container } = render(<Icon glyph={statusMinorGlyph} />);
    expect(container.querySelector("circle")).toHaveAttribute(
      "fill",
      "currentColor",
    );
  });

  it.each(Object.entries(glyphs))(
    "draws %s with no React warning",
    (_name, glyph) => {
      const warned = vi.spyOn(console, "error").mockImplementation(() => {});
      const { container } = render(<Icon glyph={glyph} />);
      expect(container.querySelector("svg *")).not.toBeNull();
      expect(warned).not.toHaveBeenCalled();
      warned.mockRestore();
    },
  );

  it("keeps the dashes of the unknown status as the board draws them", () => {
    const { container } = render(<Icon glyph={statusUnknownGlyph} />);
    expect(container.querySelector("circle")).toHaveAttribute(
      "stroke-dasharray",
      "3.5 3",
    );
  });

  it("is decorative unless it carries a label", () => {
    const { container, rerender } = render(<Icon glyph={houseGlyph} />);
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    rerender(<Icon glyph={houseGlyph} label="Home" />);
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-label",
      "Home",
    );
  });
});
// Unit tests of the Icon: Phosphor and the app's own glyphs, the fill, and its accessible name.
