import { tokens } from "@cellscribe/tokens";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TrendChart, type TrendData } from "./trend-chart";

const values = [
  74.1, 75.0, 74.6, 73.9, 75.3, 74.8, 74.2, 75.6, 74.9, 74.4, 75.1, 74.7, 63.8,
  51.5,
];
const data: TrendData = {
  points: values.map((value, index) => ({ label: `${index + 4} Nov`, value })),
  ticks: [80, 70, 60, 50].map((value) => ({ value, label: `${value}%` })),
  domain: [45, 80],
  band: { low: 71.8, high: 77.2 },
  episode: { start: 12, end: 13, label: "Episode R-12" },
};
const sentence =
  "Daily PSCell change success for NR_0412_2 from 4 to 17 November.";
const table = {
  caption: "PSCell change success on NR_0412_2, by day",
  columns: ["Day", "Value", "Normal range", "In the episode"],
  rows: data.points.map((point) => ({
    label: point.label,
    cells: [`${point.value}%`, "71.8 to 77.2%", "No"],
  })),
};
const legend = {
  line: "PSCell change success",
  band: "Normal for this cell, learned from 8 weeks",
  episode: "Network-wide episode",
};

function renderChart(overrides: Partial<TrendData> = {}) {
  return render(
    <TrendChart
      label={sentence}
      data={{ ...data, ...overrides }}
      legend={legend}
      table={table}
    />,
  );
}

describe("TrendChart (D4)", () => {
  it("is an image named by its sentence, in the token viewBox", () => {
    renderChart();
    const image = screen.getByRole("img", { name: sentence });
    const [width, height] = tokens.trend.viewBox;
    expect(image).toHaveAttribute("viewBox", `0 0 ${width} ${height}`);
  });

  it("draws the board's grid, axis labels and normal band", () => {
    const { container } = renderChart();
    const lines = container.querySelectorAll("line.stroke-grid");
    expect(lines).toHaveLength(4);
    expect(Number(lines[1]!.getAttribute("y1"))).toBeCloseTo(55.7, 1);
    expect(Number(lines[3]!.getAttribute("y1"))).toBeCloseTo(147.1, 1);
    const band = container.querySelector("rect.fill-band")!;
    expect(Number(band.getAttribute("y"))).toBeCloseTo(22.8, 1);
    expect(Number(band.getAttribute("height"))).toBeCloseTo(24.7, 1);
    for (const text of ["80%", "50%", "4 Nov", "10 Nov", "17 Nov"]) {
      expect(container.querySelector("svg")).toHaveTextContent(text);
    }
  });

  it("shades and names the episode and dots its days, the last one larger", () => {
    const { container } = renderChart();
    const shade = container.querySelector("rect.fill-episode")!;
    expect(Number(shade.getAttribute("x"))).toBeCloseTo(562, 0);
    expect(Number(shade.getAttribute("width"))).toBeCloseTo(76, 0);
    expect(container.querySelector("svg")).toHaveTextContent("Episode R-12");
    const radii = [...container.querySelectorAll("circle")].map((dot) =>
      dot.getAttribute("r"),
    );
    expect(radii).toEqual(["3.5", "4.5"]);
  });

  it("draws the line at the trend weight and dashes a comparison", () => {
    const { container } = renderChart({ comparison: values.map(() => 74.5) });
    expect(
      container
        .querySelector("path.stroke-accent")
        ?.getAttribute("stroke-width"),
    ).toBe(String(tokens.chart.lineTrend));
    expect(
      container
        .querySelector("path.stroke-series-2")
        ?.getAttribute("stroke-dasharray"),
    ).toBe("4 3");
  });

  it("dots only the last day when there is no episode", () => {
    const { container } = renderChart({ episode: undefined });
    expect(container.querySelector("rect.fill-episode")).toBeNull();
    expect(container.querySelectorAll("circle")).toHaveLength(1);
  });

  it("explains its marks in a legend", () => {
    renderChart();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      legend.line,
      legend.band,
      legend.episode,
    ]);
  });

  it("gives every day to screen readers as a table", () => {
    renderChart();
    const view = screen.getByRole("table", { name: table.caption });
    expect(within(view).getAllByRole("rowheader")).toHaveLength(14);
    expect(within(view).getAllByRole("columnheader")).toHaveLength(4);
  });

  it("has no period switch unless one is given", () => {
    renderChart();
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("switches the period through a segmented control and raises the choice", async () => {
    const onChange = vi.fn();
    render(
      <TrendChart
        label={sentence}
        data={data}
        legend={legend}
        table={table}
        period={{
          label: "Chart period",
          options: [
            { value: "days", label: "14 days" },
            { value: "hour", label: "17 Nov by hour" },
          ],
          value: "days",
          onChange,
        }}
      />,
    );
    const group = screen.getByRole("group", { name: "Chart period" });
    expect(
      within(group).getByRole("button", { name: "14 days" }),
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(
      within(group).getByRole("button", { name: "17 Nov by hour" }),
    );
    expect(onChange).toHaveBeenCalledWith("hour");
  });
});
// Unit tests of the TrendChart: its name and viewBox, the D4 geometry, episode and dots, comparison, legend and table view.
