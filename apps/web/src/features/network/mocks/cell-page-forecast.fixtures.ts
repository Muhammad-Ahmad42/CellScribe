import type { CellForecastPage } from "../lib/cell-page-types";
import { AS_OF, CELL_NR04122 } from "./cell-page-cells.fixtures";
import { dayBefore } from "./cell-page-seed";

const WEEKS = [52.1, 50.4, 49.2, 47.0, 45.3, 43.6, 41.2, 38.9];
const PROJECTION = [36.8, 34.7, 32.6, 30.4];

const week = (index: number) => dayBefore("2026-11-16", (7 - index) * 7);
const ahead = (index: number) => dayBefore("2026-11-23", -index * 7);

export const forecastsNr04122: CellForecastPage = {
  data: [
    {
      cell: {
        id: CELL_NR04122,
        name: "NR_0412_2",
        site: "0412",
        band: "n78",
        groups: [
          {
            id: "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60",
            name: "North cluster",
            kind: "cluster",
          },
        ],
      },
      kpi: {
        code: "dl_throughput",
        name: "Downlink throughput",
        unit: "Mbps",
        direction: "falling",
      },
      weeks_to_congestion: 4,
      congestion_on: "2026-12-15",
      reason: null,
      last_data_on: AS_OF,
      now: 38.9,
      limit: 30,
      change_per_week: -2.1,
      trend: {
        grain: "week",
        points: WEEKS.map((value, index) => ({
          period_start: week(index),
          value,
        })),
      },
      projection: PROJECTION.map((value, index) => ({
        period_start: ahead(index),
        value,
      })),
      next_hour: {
        now: "busy",
        next: "congested",
        hour_start: "2026-11-17T12:00:00Z",
      },
    },
  ],
  next_cursor: null,
  total: 1,
  as_of_day: AS_OF,
  granularity: "hourly",
  latest_load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
  group: null,
  stale: null,
  partial: null,
  withheld_actions: [],
};
// D5's capacity row (D5 §6, D8 §6, proposed values): NR_0412_2's downlink throughput, eight weeks falling to its 30 Mbps limit.
