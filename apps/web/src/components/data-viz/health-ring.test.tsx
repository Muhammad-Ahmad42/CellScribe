import { tokens } from "@cellscribe/tokens";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HealthRing } from "./health-ring";

describe("HealthRing (D1)", () => {
  it("is an image named by its sentence, with the score in the middle", () => {
    const { container } = render(
      <HealthRing score={92} label="Data health 92 out of 100" />,
    );
    expect(
      screen.getByRole("img", { name: "Data health 92 out of 100" }),
    ).toBeInTheDocument();
    const score = screen.getByText("92");
    expect(score).toHaveAttribute("aria-hidden", "true");
    expect(score.className).toContain("text-ring-score");
    expect(container.firstElementChild?.className).toContain(
      "size-health-ring",
    );
  });

  it("fills the arc to the score, as the board draws 92", () => {
    const { container } = render(
      <HealthRing score={92} label="Data health 92 out of 100" />,
    );
    const [track, arc] = container.querySelectorAll("circle");
    expect(track?.getAttribute("class")).toContain("stroke-ring-track");
    expect(arc).toHaveAttribute("stroke-dasharray", "219.7 238.8");
    expect(arc).toHaveAttribute("stroke-width", String(tokens.ring.stroke));
    expect(arc).toHaveAttribute("transform", "rotate(-90 44 44)");
  });

  it("shows only the track at zero and stops at full", () => {
    const empty = render(
      <HealthRing score={0} label="Data health 0 out of 100" />,
    );
    expect(empty.container.querySelectorAll("circle")).toHaveLength(1);
    const over = render(<HealthRing score={140} label="Over" />);
    expect(over.container.querySelectorAll("circle")[1]).toHaveAttribute(
      "stroke-dasharray",
      "238.8 238.8",
    );
  });

  it("shows the track and the missing mark without a score, never a zero", () => {
    const { container } = render(
      <HealthRing score={null} missing="—" label="Data health not scored" />,
    );
    expect(container.querySelectorAll("circle")).toHaveLength(1);
    expect(screen.getByText("—")).toHaveAttribute("aria-hidden", "true");
    expect(container).not.toHaveTextContent("0");
  });

  it("reveals its arc only when asked", () => {
    const { container, rerender } = render(<HealthRing score={92} label="a" />);
    const arc = () => container.querySelectorAll("circle")[1];
    expect(arc()?.getAttribute("class")).not.toContain("ring-reveal");
    rerender(<HealthRing score={92} label="a" reveal />);
    expect(arc()?.getAttribute("class")).toContain("ring-reveal");
  });
});
// Unit tests of the HealthRing: its name and score, the arc for 92, the empty and full ends, a missing score and the reveal.
