import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DemoDataBadge } from "./demo-data-badge";

describe("DemoDataBadge (C1 §4.3)", () => {
  it("C1 shows its word, marked for captures to find its box", () => {
    render(<DemoDataBadge label="Demo data" />);
    const badge = screen.getByText("Demo data");
    expect(badge).toHaveAttribute("data-demo-badge");
  });

  it("C1 is a landmark of its own, an aside named by its word", () => {
    render(<DemoDataBadge label="Demo data" />);
    expect(
      screen.getByRole("complementary", { name: "Demo data" }),
    ).toHaveTextContent("Demo data");
  });

  it("C1 takes no space and no clicks, above every layer", () => {
    render(<DemoDataBadge label="Demo data" />);
    const badge = screen.getByText("Demo data");
    expect(badge).toHaveClass(
      "fixed",
      "pointer-events-none",
      "z-(--z-demo-badge)",
    );
  });

  it("C1 AC28 moves to the top end while a sheet from the foot is open", () => {
    render(<DemoDataBadge label="Demo data" />);
    expect(screen.getByText("Demo data")).toHaveClass(
      "bottom-bottombar",
      "in-data-foot-sheet:top-3",
      "in-data-foot-sheet:bottom-auto",
    );
  });

  it("C1 offers no way to hide it", () => {
    render(<DemoDataBadge label="Demo data" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
// Tests the Demo data badge: its word, capture mark and landmark, its fixed place above everything, and nothing that hides it.
