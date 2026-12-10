import {
  congestionStateValues,
  dataGrainValues,
  forecastReasonValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  groupRefSchema,
  maybeNumber,
  maybeText,
  staleSchema,
} from "./cell-page-common-schemas";

const pointSchema = z.object({ period_start: z.string(), value: maybeNumber });
const congestion = z.enum(congestionStateValues);

const forecastSchema = z.object({
  cell: z.object({
    id: z.number(),
    name: z.string(),
    site: z.string(),
    band: maybeText,
    groups: z.array(groupRefSchema),
  }),
  kpi: z.object({
    code: z.string(),
    name: z.string(),
    unit: z.string(),
    direction: z.enum(["rising", "falling"]),
  }),
  weeks_to_congestion: maybeNumber,
  congestion_on: maybeText,
  reason: z.nullable(z.enum(forecastReasonValues)),
  last_data_on: maybeText,
  now: maybeNumber,
  limit: maybeNumber,
  change_per_week: maybeNumber,
  trend: z.object({
    grain: z.enum(["day", "week"]),
    points: z.array(pointSchema),
  }),
  projection: z.array(pointSchema),
  next_hour: z.nullable(
    z.object({ now: congestion, next: congestion, hour_start: z.string() }),
  ),
});

export const cellForecastPageSchema = z.object({
  data: z.array(forecastSchema),
  next_cursor: maybeText,
  total: z.number(),
  as_of_day: maybeText,
  granularity: z.enum(dataGrainValues),
  latest_load_id: maybeText,
  group: z.nullable(groupRefSchema),
  stale: staleSchema,
  partial: z.nullable(z.object({ missing_cells: z.number() })),
  withheld_actions: z.array(
    z.object({
      action: z.string(),
      code: z.enum(withheldActionCodeValues),
      reason: z.string(),
      required_roles: z.array(z.string()),
    }),
  ),
});
// The Zod shape of GET /forecasts?cell_id= as D5's Capacity tab reads it (D8 §6): one cell's forecast row.
