import type { components } from "@cellscribe/contracts";

type Spark = components["schemas"]["Spark"];
type Domain = readonly [number, number];

const BAND_SHARE = 7;

const ROOM = {
  inside: { above: 2, below: 13 },
  below: { above: 3, below: 12 },
  above: { above: 11, below: 4 },
} as const;

function sideOf(latest: number | undefined, low: number, high: number) {
  if (latest === undefined) return "inside";
  if (latest < low) return "below";
  if (latest > high) return "above";
  return "inside";
}

export function sparkDomain(spark: Spark): Domain | undefined {
  const { band } = spark;
  if (!band) return undefined;
  const values = spark.values.filter((value) => value !== null);
  const width = band.high - band.low;
  const room = ROOM[sideOf(values.at(-1), band.low, band.high)];
  const low = band.low - (room.below / BAND_SHARE) * width;
  const high = band.high + (room.above / BAND_SHARE) * width;
  return [Math.min(low, ...values), Math.max(high, ...values)];
}
// A KPI card's sparkline scale (D1 §4.2): the band keeps a fixed share of the height, with room on the side the latest value left it.
