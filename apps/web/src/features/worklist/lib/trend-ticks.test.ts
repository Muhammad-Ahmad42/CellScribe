import { describe, expect, it } from "vitest";

import { trendTicks } from "./trend-ticks";

describe("trendTicks (D4)", () => {
  it("draws the reference every 10 points from 50 to 80", () => {
    expect(trendTicks([74.1, 63.8, 51.5, 71.8, 77.2])).toEqual({
      values: [80, 70, 60, 50],
      domain: [45, 80],
    });
  });

  it("suits small rates and never goes below zero", () => {
    const { values, domain } = trendTicks([0.4, 0.8, 0.7, 1.9]);
    expect(values).toEqual([2, 1.5, 1, 0.5, 0]);
    expect(domain).toEqual([0, 2]);
  });

  it("keeps a few lines for large counts", () => {
    const { values } = trendTicks([1760, 420, 980]);
    expect(values.length).toBeLessThanOrEqual(6);
    expect(values[0]).toBeGreaterThanOrEqual(1760);
    expect(values.at(-1)).toBeLessThanOrEqual(420);
  });

  it("holds a flat or missing series", () => {
    expect(trendTicks([5, 5]).domain[1]).toBeGreaterThan(5);
    expect(trendTicks([]).domain).toEqual([0, 1]);
  });
});
// Unit tests of the trend's grid lines: the reference's own, small rates, large counts, and a flat or missing series.
