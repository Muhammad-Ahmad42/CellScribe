import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Divider } from "./divider";

describe("Divider (cs-divider, B43)", () => {
  it("draws a hairline in the border colour by default", () => {
    const { container } = render(<Divider />);
    expect(container.querySelector("hr")?.className).toContain("bg-border");
  });

  it("takes the rail's border and the glass line on glass", () => {
    const { container, rerender } = render(<Divider tone="rail" />);
    expect(container.querySelector("hr")?.className).toContain(
      "bg-rail-border",
    );
    rerender(<Divider tone="glass" />);
    expect(container.querySelector("hr")?.className).toContain("bg-glass-line");
  });
});
// Unit tests of the divider: its default hairline, the rail's tone and the glass tone.
