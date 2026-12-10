import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Heatmap, type HeatmapRow } from "./heatmap";

const quiet = Array.from({ length: 12 }, () => ({ level: 0 as const }));
const rows: HeatmapRow[] = [
  {
    label: "North",
    days: [
      ...quiet,
      { level: 3, critical: true },
      { level: 3, critical: true },
    ],
  },
  { label: "South", days: [...quiet, { level: 2 }, { level: 1 }] },
];
const sentence =
  "Heatmap of 2 groups over 14 days, 4 to 17 Nov. Critical days: North on 16 and 17 Nov.";
const table = {
  caption: "Cells below their own normal, by group and day",
  columns: ["Group", "16 Nov", "17 Nov"],
  rows: [
    {
      label: "North",
      cells: ["Far below normal, critical", "Far below normal, critical"],
    },
    { label: "South", cells: ["Below normal", "Slightly below normal"] },
  ],
};
const legend = {
  normal: "Normal",
  far: "Far below normal",
  critical: "Critical day",
};

function renderHeatmap() {
  return render(
    <Heatmap
      label={sentence}
      rows={rows}
      axis={{ start: "4 Nov", end: "17 Nov" }}
      legend={legend}
      table={table}
    />,
  );
}

describe("Heatmap (D1, P14)", () => {
  it("is one image named by its sentence, holding the groups and dates", () => {
    renderHeatmap();
    const image = screen.getByRole("img", { name: sentence });
    expect(image).toHaveTextContent("North");
    expect(image).toHaveTextContent("4 Nov");
    expect(image).toHaveTextContent("17 Nov");
  });

  it("lays out a label column and one column per day", () => {
    const { container } = renderHeatmap();
    const group = container.querySelector<HTMLElement>("[style]")!;
    expect(group.style.gridTemplateColumns).toBe(
      "var(--spacing-heatmap-label) repeat(14, minmax(0, 1fr))",
    );
    expect(group.children).toHaveLength(15);
  });

  it("draws four strengths and rings a critical day", () => {
    const { container } = renderHeatmap();
    const days = [...container.querySelectorAll(".h-heatmap-cell")];
    expect(days).toHaveLength(28);
    expect(days[0]?.className).toContain("bg-heatmap-0");
    expect(days[13]?.className).toContain("bg-heatmap-3");
    expect(days[13]?.className).toContain("shadow-(--shadow-heatmap-critical)");
    expect(days[26]?.className).toContain("bg-heatmap-2");
    expect(days[26]?.className).not.toContain("shadow-");
  });

  it("explains the strengths in its legend", () => {
    renderHeatmap();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Normal",
      "Far below normal",
      "Critical day",
    ]);
    expect(items[2]?.firstElementChild?.className).toContain(
      "shadow-(--shadow-heatmap-critical)",
    );
  });

  it("outlines a missing day, with its own legend entry only then", () => {
    const { container } = render(
      <Heatmap
        label="Heatmap"
        rows={[{ label: "North", days: [{ level: 0, missing: true }] }]}
        axis={{ start: "4 Nov", end: "4 Nov" }}
        legend={{ ...legend, missing: "No data" }}
        table={table}
      />,
    );
    const day = container.querySelector(".h-heatmap-cell");
    expect(day?.className).toContain("shadow-(--shadow-pill-outline)");
    expect(day?.className).not.toContain("bg-heatmap");
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toContain("No data");
  });

  it("gives every square to screen readers as a table", () => {
    renderHeatmap();
    const view = screen.getByRole("table", { name: table.caption });
    expect(
      within(view).getByRole("rowheader", { name: "North" }),
    ).toBeInTheDocument();
    expect(within(view).getAllByRole("cell")).toHaveLength(4);
  });
});
// Unit tests of the Heatmap: its name, the column layout, strengths and critical rings, the legend and the table view.
