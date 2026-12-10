import type { HeatmapRow } from "@/components/data-viz/heatmap";
import type { TrendData } from "@/components/data-viz/trend-chart";

const VALUES = [
  74.1, 75.0, 74.6, 73.9, 75.3, 74.8, 74.2, 75.6, 74.9, 74.4, 75.1, 74.7, 63.8,
  51.5,
];

export const TREND_DATA: TrendData = {
  points: VALUES.map((value, index) => ({
    label: `${index + 4} Nov`,
    value,
  })),
  ticks: [80, 70, 60, 50].map((value) => ({ value, label: `${value}%` })),
  domain: [45, 80],
  band: { low: 71.8, high: 77.2 },
  comparison: VALUES.map((value) => value - 3),
  episode: { start: 12, end: 13, label: "R-12" },
};

export const TREND_ROWS = TREND_DATA.points.map((point) => ({
  label: point.label,
  cells: [`${point.value}%`],
}));

const LEVELS = [0, 1, 0, 2, 0, 1, 3, 0, 0, 2, 1, 0, 3, 3] as const;

export const HEATMAP_ROWS: HeatmapRow[] = [0, 1, 2].map((row) => ({
  label: `NR_0${row + 4}12_${row + 1}`,
  days: LEVELS.map((level, index) => ({
    level: row === 0 ? level : (LEVELS[(index + row * 3) % LEVELS.length] ?? 0),
    critical: row === 0 && index === LEVELS.length - 1,
  })),
}));

export const HEATMAP_TABLE_ROWS = HEATMAP_ROWS.map((row) => ({
  label: row.label,
  cells: [String(row.days.filter((day) => day.level > 0).length)],
}));
// Sample series for the additions page's charts, in the shape the TrendChart and Heatmap take.
