export type SparkShape = {
  box: readonly [number, number];
  band: readonly [number, number, number, number];
  episode?: readonly [number, number, number, number];
  floor: number;
  points: readonly (readonly [number, number])[];
  dot: readonly [number, number, number];
};

export const CARD_SPARK: SparkShape = {
  box: [120, 40],
  band: [0, 8, 120, 8],
  floor: 40,
  points: [
    [0, 12],
    [10, 11],
    [20, 13],
    [30, 12],
    [40, 11],
    [50, 12],
    [60, 13],
    [70, 12],
    [80, 12],
    [90, 11],
    [100, 13],
    [110, 22],
    [120, 34],
  ],
  dot: [120, 34, 3],
};

export const HERO_SPARK: SparkShape = {
  box: [620, 120],
  band: [0, 38, 620, 15],
  episode: [548, 0, 72, 104],
  floor: 104,
  points: [
    [0, 46.3],
    [47.7, 45.2],
    [95.4, 47.3],
    [143.1, 45.7],
    [190.8, 44.8],
    [238.5, 46.9],
    [286.2, 47.6],
    [333.8, 45.8],
    [381.5, 45.5],
    [429.2, 46.7],
    [476.9, 45.1],
    [524.6, 46.1],
    [572.3, 59],
    [620, 80.8],
  ],
  dot: [620, 80.8, 4],
};

export const CAUSES = [
  { key: "transport", value: 82, strong: true },
  { key: "interference", value: 11, strong: false },
  { key: "capacity", value: 7, strong: false },
] as const;
// The drawn series of the Cards board's two charts and its three likely causes, as the export's markup gives them.
