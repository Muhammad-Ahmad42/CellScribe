import { tokens } from "@cellscribe/tokens";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Sparkline } from "./sparkline";

const series = [74.1, 75.2, 74.6, 73.9, 75.8, 74.4, 51.5];
const band = { low: 71.8, high: 77.2 };

function svgOf(container: HTMLElement) {
  return container.querySelector("svg")!;
}

describe("Sparkline (cs-spark)", () => {
  it("takes the row size from the tokens and hides itself from screen readers", () => {
    const { container } = render(<Sparkline values={series} />);
    const svg = svgOf(container);
    const [width, height] = tokens.spark.row;
    expect(svg).toHaveAttribute("width", String(width));
    expect(svg).toHaveAttribute("height", String(height));
    expect(svg).toHaveAttribute("viewBox", `0 0 ${width} ${height}`);
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("becomes an image with a sentence when labelled", () => {
    render(
      <Sparkline
        size="episode"
        values={series}
        label="PSCell change success, steady, then falling on 17 November"
      />,
    );
    const image = screen.getByRole("img", {
      name: "PSCell change success, steady, then falling on 17 November",
    });
    expect(image).toHaveAttribute("width", String(tokens.spark.episode[0]));
  });

  it("draws the line thin in rows and strong on cards, unless told", () => {
    const row = render(<Sparkline values={series} />);
    const card = render(<Sparkline size="kpi" values={series} />);
    const table = render(
      <Sparkline size="kpi" weight="regular" values={series} />,
    );
    const width = (result: typeof row) =>
      result.container
        .querySelector("path.stroke-accent")
        ?.getAttribute("stroke-width");
    expect(width(row)).toBe(String(tokens.chart.line));
    expect(width(card)).toBe(String(tokens.chart.lineKpi));
    expect(width(table)).toBe(String(tokens.chart.line));
  });

  it("lays the line on its normal band with the area under it", () => {
    const { container } = render(
      <Sparkline size="kpi" values={series} band={band} area />,
    );
    const rect = container.querySelector("rect.fill-band")!;
    expect(rect).toHaveAttribute("x", "0");
    expect(rect).toHaveAttribute("width", String(tokens.spark.kpi[0]));
    expect(Number(rect.getAttribute("height"))).toBeGreaterThan(0);
    expect(container.querySelector("path.fill-accent-soft")).not.toBeNull();
  });

  it("dashes the comparison and shades the episode", () => {
    const { container } = render(
      <Sparkline
        values={series}
        comparison={[74, 74, 75, 74, 75, 74, 74]}
        episode={{ start: 5, end: 6 }}
      />,
    );
    const comparison = container.querySelector("path.stroke-series-2")!;
    expect(comparison).toHaveAttribute("stroke-dasharray", "4 3");
    expect(comparison).toHaveAttribute(
      "stroke-width",
      String(tokens.chart.comparison),
    );
    const episode = container.querySelector("rect.fill-episode")!;
    const end =
      Number(episode.getAttribute("x")) + Number(episode.getAttribute("width"));
    expect(end).toBeCloseTo(tokens.spark.row[0]);
  });

  it("ends on a ringed dot at the last known value", () => {
    const { container } = render(
      <Sparkline size="kpi" values={[...series, null]} endDot />,
    );
    const dot = container.querySelector("circle")!;
    const step = tokens.spark.kpi[0] / series.length;
    expect(Number(dot.getAttribute("cx"))).toBeCloseTo(
      step * (series.length - 1),
    );
    expect(dot).toHaveAttribute("stroke-width", String(tokens.chart.dotRing));
    expect(dot.getAttribute("class")).toContain("stroke-surface-1");
  });

  it("leaves a gap where a value is missing, never a zero", () => {
    const { container } = render(
      <Sparkline values={[74, 75, null, 74, 51.5]} domain={[50, 80]} />,
    );
    const path = container
      .querySelector("path.stroke-accent")!
      .getAttribute("d")!;
    expect(path.match(/M/g)).toHaveLength(2);
  });

  it("reveals on first render only when asked", () => {
    const { container, rerender } = render(<Sparkline values={series} />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("class")).not.toContain("line-reveal");
    rerender(<Sparkline values={series} reveal />);
    expect(svg.getAttribute("class")).toContain("line-reveal");
  });
});
// Unit tests of the Sparkline: token sizes and strokes, its name, band, area, comparison, episode, end dot, gaps and reveal.
