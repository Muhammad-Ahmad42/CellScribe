import type { CellSeries } from "../lib/cell-page-types";

const NOT_LOADED = {
  code: "not_counted",
  text: "No file for this day",
} as const;
const BEFORE_DATA = {
  code: "nil",
  text: "Before the cell's first file",
} as const;
const PARTIAL_DAYS = [3, 7, 8];
const NO_BASELINE = { days_available: 9, days_needed: 28 };

export function partialForm(series: CellSeries): CellSeries {
  const points = series.points.map((point, index) =>
    PARTIAL_DAYS.includes(index)
      ? { ...point, value: null, missing_reason: NOT_LOADED, coverage: null }
      : point,
  );
  const loaded = points.filter((point) => point.value !== null).length;
  const daily = series.grain === "day";
  return { ...series, points, days_loaded: daily ? loaded : null };
}

export function noBaselineForm(series: CellSeries): CellSeries {
  const first = series.points.length - NO_BASELINE.days_available;
  const points = series.points.map((point, index) => ({
    ...point,
    value: index < first ? null : point.value,
    missing_reason: index < first ? BEFORE_DATA : point.missing_reason,
    low: null,
    high: null,
    median: null,
  }));
  return {
    ...series,
    points,
    baseline_window_days: null,
    baseline_gap: NO_BASELINE,
    episodes: [],
    days_loaded: series.grain === "day" ? NO_BASELINE.days_available : null,
  };
}

export function dailyOnlyForm(series: CellSeries): CellSeries {
  return {
    ...series,
    granularity: "daily",
    points: series.points.map((point) => ({ ...point, coverage: null })),
  };
}
// Mock only: D5's series forms named in its states (D5 §8): partial (11 of 14 days), no normal yet (9 of 28 days), daily data only.
