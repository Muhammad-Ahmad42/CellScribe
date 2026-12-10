import { describe, expect, it } from "vitest";

import { sparkScale } from "./spark-scale";

const band = { low: 60, high: 72 };
const spark = (values: (number | null)[]) => ({
  values,
  band,
  episode_from: null,
});

describe("sparkScale (D1, E6)", () => {
  it("keeps the room on the side the line left", () => {
    expect(sparkScale(spark([66, 50]), "row")).toEqual([40, 76]);
    expect(sparkScale(spark([66, 80]), "row")).toEqual([56, 92]);
    expect(sparkScale(spark([66, 50]), "episode")).toEqual([29, 79]);
  });

  it("never leaves a value out, and has no scale without a band", () => {
    expect(sparkScale(spark([66, null, 10]), "row")).toEqual([10, 76]);
    expect(sparkScale({ ...spark([1]), band: null }, "row")).toBeUndefined();
  });
});
// Unit tests of the worklist's sparkline scale: the band's share, the room on the side the line left, and no value cut off.
