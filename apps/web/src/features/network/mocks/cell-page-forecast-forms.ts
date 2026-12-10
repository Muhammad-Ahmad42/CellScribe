import type { CellForecastPage } from "../lib/cell-page-types";

export function shortForecast(page: CellForecastPage): CellForecastPage {
  const data = page.data.map((row) => ({
    ...row,
    weeks_to_congestion: null,
    congestion_on: null,
    reason: "not_enough_history" as const,
    change_per_week: null,
    trend: { ...row.trend, points: row.trend.points.slice(-2) },
    projection: [],
  }));
  return structuredClone({ ...page, data });
}
// Mock only: D5's capacity row with too little history to project (D8's not_enough_history form).
