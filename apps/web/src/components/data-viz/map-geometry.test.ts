import { describe, expect, it } from "vitest";

import { placeCentre, sceneBounds, sectorRing } from "./map-geometry";

const sector = {
  id: "a",
  label: "a",
  lat: 24.7,
  lon: 46.7,
  azimuth: 0,
  state: "normal" as const,
};

describe("map geometry", () => {
  it("D6 draws a wedge from the site and back, pointing at its azimuth", () => {
    const ring = sectorRing(sector);
    expect(ring[0]).toEqual([46.7, 24.7]);
    expect(ring[ring.length - 1]).toEqual([46.7, 24.7]);
    expect(Math.max(...ring.map(([, lat]) => lat))).toBeGreaterThan(24.7);
  });

  it("D6 draws a circle round a site with no azimuth", () => {
    const ring = sectorRing({ ...sector, azimuth: null });
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    expect(ring.length).toBeGreaterThan(12);
  });

  it("K14 bounds points and a track together", () => {
    const scene = {
      sectors: [],
      points: [{ id: "p", label: "p", lat: 1, lon: 2, number: 1 }],
      track: { coordinates: [[5, 0] as const, [3, 4] as const] },
    };
    expect(sceneBounds(scene)).toEqual([
      [2, 0],
      [5, 4],
    ]);
    expect(placeCentre(scene, "p")).toEqual([2, 1]);
    expect(sceneBounds({ sectors: [], points: [] })).toBeNull();
  });
});
// Unit tests of the map's geometry: wedges, circles, bounds and a place's centre.
