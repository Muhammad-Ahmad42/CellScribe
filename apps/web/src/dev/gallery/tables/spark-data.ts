import { tokens } from "@cellscribe/tokens";

import { SPARK_DOT } from "@/components/data-viz/chart-geometry";

const [, HEIGHT] = tokens.spark.kpi;

export const SPARK_DOMAIN = [SPARK_DOT, HEIGHT - SPARK_DOT] as const;

export type BoardSpark = {
  values: (number | null)[];
  band: { low: number; high: number };
  area: boolean;
};

function spark(
  points: readonly number[],
  band: readonly [number, number],
  area = true,
): BoardSpark {
  const [top, height] = band;
  const values = Array.from({ length: 13 }, (_, index) => {
    const y = points[index];
    return y === undefined ? null : HEIGHT - y;
  });
  return {
    values,
    band: { low: HEIGHT - top - height, high: HEIGHT - top },
    area,
  };
}

export const SPARKS = {
  episode: spark([11, 10, 12, 11, 10, 12, 11, 12, 11, 10, 12, 20, 25], [8, 7]),
  nr0412: spark([12, 11, 13, 12, 11, 12, 13, 12, 12, 11, 13, 17, 24], [8, 7]),
  nr0388: spark([11, 12, 11, 12, 11, 13, 12, 11, 12, 13, 15, 17, 18], [8, 7]),
  nr0291: spark([10, 11, 10, 12, 13, 12, 14, 15, 15, 17, 18, 19, 21], [7, 7]),
  nr0107: spark([20, 19, 20, 19, 20, 19, 18, 16, 14, 12, 9, 7, 6], [15, 7]),
  nr0614: spark([11, 12, 11, 12, 11, 12, 11, 12, 12, 13, 13, 14, 14], [8, 7]),
  nr0533: spark([9, 8, 9, 8, 9, 8, 9, 8, 9, 8, 9], [6, 6], false),
} as const;
// The Tables board's 14-day sparks, written as the export's points (y from the top of the 96 by 28 box) and its normal bands.
