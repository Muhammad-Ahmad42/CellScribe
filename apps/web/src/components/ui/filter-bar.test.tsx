import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FilterBar } from "./filter-bar";
import { FilterSlot } from "./filter-slot";

describe("FilterBar", () => {
  it("marks the row, bottom-aligns it and keeps the caller's class", () => {
    render(
      <FilterBar data-testid="bar" className="w-full">
        <FilterSlot data-testid="slot">x</FilterSlot>
      </FilterBar>,
    );
    const bar = screen.getByTestId("bar");
    expect(bar).toHaveAttribute("data-filter-bar");
    expect(bar.className).toContain("items-end");
    expect(bar.className).toContain("flex-wrap");
    expect(bar.className).toContain("w-full");
    expect(screen.getByTestId("slot").className).toContain("h-control");
  });
});
// Unit tests of the FilterBar and FilterSlot: the marker, the alignment and the slot height.
