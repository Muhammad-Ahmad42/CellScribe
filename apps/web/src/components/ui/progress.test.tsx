import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Progress } from "./progress";

describe("Progress (Inputs board)", () => {
  it("is a progressbar with its value", () => {
    render(<Progress value={42} label="Upload" />);
    const bar = screen.getByRole("progressbar", { name: "Upload" });
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(bar.className).toContain("h-meter");
  });
});
// Unit tests of the progress: its roles, states and events.
