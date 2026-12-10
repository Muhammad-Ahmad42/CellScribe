import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TrendChart, type TrendData } from "./trend-chart";

const FRAME = 316;
const data: TrendData = {
  points: Array.from({ length: 14 }, (_, index) => ({
    label: `${index + 4} Nov`,
    value: 75 - index,
  })),
  ticks: [80, 50].map((value) => ({ value, label: `${value}%` })),
  domain: [45, 80],
  band: { low: 71.8, high: 77.2 },
  episode: { start: 12, end: 13, label: "Episode R-12" },
};

let viewport = 390;
let resize: () => void = () => undefined;

function renderChart(episode = data.episode) {
  const { container } = render(
    <TrendChart
      label="Daily PSCell change success"
      data={{ ...data, episode }}
      legend={{ line: "PSCell change success" }}
      table={{ caption: "By day", columns: ["Day"], rows: [] }}
    />,
  );
  return container;
}

const texts = (container: HTMLElement) =>
  [...container.querySelectorAll("svg text")].map((text) => text.textContent);

beforeEach(() => {
  viewport = 390;
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return viewport >= Number(/\d+/.exec(query)?.[0]);
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(measure: () => void) {
        resize = measure;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ width: FRAME, height: 196 }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("TrendChart under the tablet breakpoint (D4 §4.3)", () => {
  it("is drawn at its frame's width, 196 high, so its labels keep their size", () => {
    renderChart();
    const image = screen.getByRole("img");
    expect(image).toHaveAttribute("viewBox", `0 0 ${FRAME} 196`);
    expect(image).toHaveAttribute("height", "196");
  });

  it("labels only the first and the last day", () => {
    const labels = texts(renderChart());
    expect(labels).toContain("4 Nov");
    expect(labels).toContain("17 Nov");
    expect(labels).not.toContain("10 Nov");
  });

  it("keeps its plot, band and shade inside the frame", () => {
    const container = renderChart();
    const line = container.querySelector("line.stroke-grid")!;
    expect(line).toHaveAttribute("x2", String(FRAME - 10));
    expect(container.querySelector("rect.fill-band")).toHaveAttribute(
      "width",
      String(FRAME - 50),
    );
    const shade = container.querySelector("rect.fill-episode")!;
    const end =
      Number(shade.getAttribute("x")) + Number(shade.getAttribute("width"));
    expect(end).toBeLessThanOrEqual(FRAME);
  });

  it("ends the episode's label inside the shade when it is late in the chart", () => {
    renderChart();
    const label = screen.getByText("Episode R-12");
    expect(label).toHaveAttribute("text-anchor", "end");
    expect(Number(label.getAttribute("x"))).toBeLessThanOrEqual(FRAME);
  });

  it("starts the label in the shade when it is early in the chart", () => {
    renderChart({ start: 2, end: 3, label: "Episode R-9" });
    expect(screen.getByText("Episode R-9")).not.toHaveAttribute("text-anchor");
  });

  it("returns to the board's drawing at 1440 in a roomy frame", () => {
    const container = renderChart();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: 670, height: 196 }),
    );
    viewport = 1440;
    act(() => resize());
    expect(screen.getByRole("img")).toHaveAttribute("viewBox", "0 0 640 196");
    expect(texts(container)).toContain("10 Nov");
  });

  it("keeps its own width at 1440 in a side column, so labels stay readable", () => {
    renderChart();
    viewport = 1440;
    act(() => resize());
    expect(screen.getByRole("img")).toHaveAttribute(
      "viewBox",
      `0 0 ${FRAME} 196`,
    );
  });

  it("is drawn at its frame's width from 1600, with the board's three days", () => {
    const container = renderChart();
    viewport = 1600;
    act(() => resize());
    expect(screen.getByRole("img")).toHaveAttribute(
      "viewBox",
      `0 0 ${FRAME} 196`,
    );
    expect(texts(container)).toContain("10 Nov");
    expect(screen.getByText("Episode R-12")).not.toHaveAttribute("text-anchor");
  });
});
// Unit tests of the TrendChart at its own width (D4 §4.3, §10): 196 high, two days and the episode label kept inside when narrow.
