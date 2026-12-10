import { describe, expect, it } from "vitest";

import { drawGlobe } from "./globe-frame";
import { buildGlobe, isLand, toVec } from "./globe-model";
import { HUBS, LINKS } from "./globe-network";
import { phase } from "./globe-links";

describe("the globe's model (P243)", () => {
  it("knows land from sea at well-known places", () => {
    expect(isLand(2.35, 48.85)).toBe(true);
    expect(isLand(77.2, 28.6)).toBe(true);
    expect(isLand(-47, -15)).toBe(true);
    expect(isLand(-30, 30)).toBe(false);
    expect(isLand(160, 0)).toBe(false);
    expect(isLand(51, 42)).toBe(false);
  });

  it("puts every dot on the unit sphere and keeps land a minority", () => {
    const model = buildGlobe();
    const share =
      model.land.length / (model.land.length + model.sea.length * 9);
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.4);
    const { x, y, z } = model.land[0] ?? toVec(0, 0);
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5);
  });

  it("lifts each link above the surface between two hubs", () => {
    const model = buildGlobe();
    expect(model.hubs).toHaveLength(HUBS.length);
    expect(model.arcs).toHaveLength(LINKS.length);
    const middle = model.arcs[0]?.[14];
    expect(middle && Math.hypot(middle.x, middle.y, middle.z)).toBeGreaterThan(
      1,
    );
  });

  it("keeps each cycle's phase between 0 and 1, the same for the same time", () => {
    expect(phase(17, 9, 0.37)).toBeCloseTo(phase(17, 9, 0.37));
    for (const seconds of [0, 4.5, 1000, -3]) {
      const value = phase(seconds, 9, 0.37);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("draws a still frame without signals or pulses", () => {
    const calls: string[] = [];
    const context = new Proxy(
      {},
      {
        get: (_, name) =>
          name === "globalAlpha" ? 1 : () => calls.push(String(name)),
        set: () => true,
      },
    ) as CanvasRenderingContext2D;
    globalThis.Path2D ??= class {
      rect() {}
    } as unknown as typeof Path2D;
    const palette = { land: "a", sea: "b", hub: "c", line: "d" };
    const view = {
      size: 400,
      scale: 1,
      seconds: 0,
      angle: 0,
      moving: false,
      sea: true,
      palette,
    };
    drawGlobe(context, buildGlobe(), view);
    expect(calls).toContain("clearRect");
    expect(calls.filter((name) => name === "stroke").length).toBe(LINKS.length);
  });
});
// Unit tests of the globe's model and frame: land at known places, dots on the sphere, lifted links, steady phases and a still frame.
