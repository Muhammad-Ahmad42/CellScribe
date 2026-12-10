import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChartLegend } from "./chart-legend";

describe("ChartLegend (D1, D4)", () => {
  it("lists each mark beside its words, the mark hidden from screen readers", () => {
    render(
      <ChartLegend
        className="gap-x-trend-legend"
        items={[
          { key: "line", mark: "bg-accent", label: "PSCell change success" },
          { key: "band", mark: "bg-band", label: "Normal for this cell" },
        ]}
      />,
    );
    const list = screen.getByRole("list");
    expect(list.className).toContain("gap-x-trend-legend");
    expect(list.className).toContain("text-meta");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    const mark = items[0]?.firstElementChild;
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark?.className).toContain("bg-accent");
    expect(items[1]).toHaveTextContent("Normal for this cell");
  });
});
// Unit tests of the ChartLegend: its marks, words and the caller's gap.
