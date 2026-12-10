import { describe, expect, it } from "vitest";

import { renderOverlay } from "./overlay-test-kit";
import { Scrim } from "./scrim";

describe("Scrim (Dialogs board)", () => {
  it("is a plain, decorative layer over the viewport", () => {
    const { container } = renderOverlay(<Scrim />);
    const scrim = container.firstElementChild;
    expect(scrim).toHaveAttribute("aria-hidden", "true");
    expect(scrim?.className).toContain("bg-scrim");
    expect(scrim?.className).toContain("fixed");
  });

  it("can sit inside a stage instead of the viewport", () => {
    const { container } = renderOverlay(<Scrim className="absolute" />);
    const classes = container.firstElementChild?.className ?? "";
    expect(classes).toContain("absolute");
    expect(classes).not.toContain("fixed");
  });
});
// Unit tests of the Scrim: decorative, the scrim colour, and its placement.
