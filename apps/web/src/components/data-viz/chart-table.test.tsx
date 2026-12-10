import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChartTable } from "./chart-table";

const table = {
  caption: "PSCell change success on NR_0412_2, by day",
  columns: ["Day", "Value", "Normal range"],
  rows: [
    { label: "16 Nov", cells: ["63.8%", "71.8 to 77.2%"] },
    { label: "17 Nov", cells: ["51.5%", "71.8 to 77.2%"] },
  ],
};

describe("ChartTable (06 §10)", () => {
  it("gives the chart's values in words, a row header first", () => {
    render(<ChartTable table={table} />);
    const view = screen.getByRole("table", { name: table.caption });
    expect(within(view).getAllByRole("columnheader")).toHaveLength(3);
    expect(
      within(view).getByRole("rowheader", { name: "17 Nov" }),
    ).toHaveAttribute("scope", "row");
    expect(
      within(view).getByRole("cell", { name: "51.5%" }),
    ).toBeInTheDocument();
  });

  it("is hidden for screen readers unless shown in a panel", () => {
    const hidden = render(<ChartTable table={table} />);
    const wrapper = hidden.container.firstElementChild;
    expect(wrapper?.className).toContain("sr-only");
    expect(wrapper?.className).not.toContain("overflow-x-auto");
    expect(wrapper).not.toHaveAttribute("tabindex");
    const shown = render(<ChartTable table={table} visible />);
    const frame = shown.container.firstElementChild;
    expect(frame?.className).not.toContain("sr-only");
    expect(frame?.className).toContain("bg-panel");
    expect(frame).toHaveAttribute("tabindex", "0");
    expect(frame).toHaveAttribute("role", "region");
  });
});
// Unit tests of the ChartTable: its caption, headers and cells, hidden or shown.
