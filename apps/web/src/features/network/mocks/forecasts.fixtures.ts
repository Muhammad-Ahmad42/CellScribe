import type {
  Forecast,
  ForecastPage,
  ForecastReason,
} from "../schemas/forecast-schema";
import {
  AS_OF_DAY,
  projectedRow,
  seeded,
  seedOf,
  unprojectedRow,
} from "./forecast-rows";

export const FORECAST_LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
export const FORECAST_LEAD_CELL = 4120;

const PROJECTED = 49;
const REASONS: readonly ForecastReason[] = [
  ...Array<ForecastReason>(4).fill("not_near_limit"),
  ...Array<ForecastReason>(2).fill("not_enough_history"),
  ...Array<ForecastReason>(4).fill("no_recent_data"),
];

const lead = projectedRow({
  id: FORECAST_LEAD_CELL,
  name: "NR_0291_3",
  site: "0291",
  now: 38,
  limit: 30,
  change: -2.1,
  risk: ["busy", "congested"],
});

function northRows(): Forecast[] {
  const next = seeded(291);
  const projected = Array.from({ length: PROJECTED }, (_, index) =>
    projectedRow(seedOf(index + 1, next)),
  );
  const none = REASONS.map((reason, index) =>
    unprojectedRow(seedOf(PROJECTED + index + 1, next), reason),
  );
  const sorted = projected.sort(
    (a, b) => (a.weeks_to_congestion ?? 0) - (b.weeks_to_congestion ?? 0),
  );
  return [lead, ...sorted, ...none];
}

export const forecastRows: readonly Forecast[] = northRows();

export function forecastPageOf(
  data: Forecast[],
  extra: Partial<ForecastPage> = {},
): ForecastPage {
  return {
    data,
    next_cursor: null,
    total: data.length,
    as_of_day: AS_OF_DAY,
    granularity: "hourly",
    latest_load_id: FORECAST_LOAD_ID,
    group: null,
    stale: null,
    partial: null,
    withheld_actions: [],
    ...extra,
  };
}

const dailyRows = forecastRows.map((row) => ({ ...row, next_hour: null }));

const historyRows = forecastRows
  .slice(0, 12)
  .map((row) => unprojectedRow(seedFrom(row), "not_enough_history"));

function seedFrom(row: Forecast) {
  return {
    id: row.cell.id,
    name: row.cell.name,
    site: row.cell.site,
    now: row.now ?? 0,
    limit: row.limit ?? 0,
    change: row.change_per_week ?? -1,
    risk: ["normal", "normal"] as ["normal", "normal"],
  };
}

export const forecastsFixtures = {
  forecastsNorth: forecastPageOf([...forecastRows]),
  forecastsEmpty: forecastPageOf([], { as_of_day: null }),
  forecastsPartial: forecastPageOf([...forecastRows], {
    partial: { missing_cells: 4 },
  }),
  forecastsStale: forecastPageOf([...forecastRows], {
    as_of_day: "2026-11-16",
    stale: { last_file_at: "2026-11-16T03:12:00Z", usual_at: "06:00" },
  }),
  forecastsDailyOnly: forecastPageOf(dailyRows, { granularity: "daily" }),
  forecastsNotEnoughHistory: forecastPageOf(historyRows),
};
// D8's fixtures (D8 §6): North's 60 cells, NR_0291_3 first, and the empty, partial, stale, daily-only and not-enough-history pages.
