import { describe, expect, it } from "vitest";

import {
  areaPath,
  bandEdges,
  extent,
  linePath,
  plotScales,
  spanEdges,
  TREND,
} from "./chart-geometry";

const plot = { start: 0, end: 100, top: 0, bottom: 50 };

describe("chart geometry", () => {
  it("finds the extent of the known values and falls back for none", () => {
    expect(extent([3, null, 9, undefined, 5])).toEqual([3, 9]);
    expect(extent([null, undefined])).toEqual([0, 1]);
  });

  it("maps days across the plot and values up it", () => {
    const scales = plotScales(5, [0, 10], plot);
    expect(scales.x(0)).toBe(0);
    expect(scales.x(4)).toBe(100);
    expect(scales.step).toBe(25);
    expect(scales.y(10)).toBe(0);
    expect(scales.y(0)).toBe(50);
  });

  it("puts the D4 grid where the board draws it", () => {
    const scales = plotScales(14, [45, 80], TREND.plot);
    expect(scales.y(80)).toBeCloseTo(10);
    expect(scales.y(70)).toBeCloseTo(55.7, 1);
    expect(scales.x(13)).toBe(630);
  });

  it("breaks the line and the area at a missing value", () => {
    const scales = plotScales(4, [0, 10], plot);
    expect(linePath([1, null, 3, 4], scales)?.match(/M/g)).toHaveLength(2);
    expect(areaPath([1, 2, 3, 4], scales, 50)).toMatch(/^M/);
    expect(linePath([null, null], scales)).toBeUndefined();
  });

  it("widens a span by half a day and clamps it to its limits", () => {
    const scales = plotScales(5, [0, 10], plot);
    expect(spanEdges({ start: 1, end: 2 }, scales, [0, 100])).toEqual({
      x: 12.5,
      width: 50,
    });
    expect(spanEdges({ start: 4, end: 4 }, scales, [0, 100])).toEqual({
      x: 87.5,
      width: 12.5,
    });
  });

  it("turns a band into its top and height", () => {
    const scales = plotScales(5, [0, 10], plot);
    expect(bandEdges({ low: 2, high: 6 }, scales)).toEqual({
      y: 20,
      height: 20,
    });
  });
});
// Unit tests of the chart geometry: extents, scales, the D4 layout, gaps in paths, spans and bands.
