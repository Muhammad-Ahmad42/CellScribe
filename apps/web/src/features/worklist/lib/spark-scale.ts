import type { Spark } from "./worklist-types";

type Domain = readonly [number, number];

const SHARES = {
  row: { band: 6, near: 2, far: 10 },
  episode: { band: 12, near: 7, far: 31 },
} as const;

export type SparkForm = keyof typeof SHARES;

export function sparkScale(spark: Spark, form: SparkForm): Domain | undefined {
  const { band } = spark;
  if (!band) return undefined;
  const values = spark.values.filter((value) => value !== null);
  const latest = values.at(-1);
  const rises = latest !== undefined && latest > band.high;
  const { band: share, near, far } = SHARES[form];
  const unit = (band.high - band.low) / share;
  const low = band.low - (rises ? near : far) * unit;
  const high = band.high + (rises ? far : near) * unit;
  return [Math.min(low, ...values), Math.max(high, ...values)];
}
// A worklist sparkline's scale (D1 §4, E6 §4): the band keeps its drawn share of the height, with the room on the side the line left it.
