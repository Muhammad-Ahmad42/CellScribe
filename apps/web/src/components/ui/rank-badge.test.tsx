import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RankBadge } from "./rank-badge";

describe("RankBadge (E6, P14)", () => {
  it("shows the rank in its rounded square", () => {
    render(<RankBadge rank={1} />);
    const badge = screen.getByText("1");
    expect(badge.className).toContain("size-rank-badge");
    expect(badge.className).toContain("rounded-rank-badge");
    expect(badge.className).toContain("bg-surface-3");
    expect(badge.className).toContain("text-badge");
    expect(badge.className).toContain("tabular-nums");
  });

  it("passes a fuller name to screen readers when given", () => {
    render(<RankBadge rank={12} aria-label="Rank 12" />);
    expect(screen.getByLabelText("Rank 12")).toHaveTextContent("12");
  });
});
// Unit tests of the RankBadge: its look from the tokens and the name it passes on.
