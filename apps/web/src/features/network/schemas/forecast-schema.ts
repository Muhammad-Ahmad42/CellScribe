import {
  type components,
  congestionStateValues,
  dataGrainValues,
  forecastKpiDirectionValues,
  forecastReasonValues,
  forecastTrendGrainValues,
  groupKindValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ForecastPage = components["schemas"]["ForecastPage"];
export type Forecast = components["schemas"]["Forecast"];
export type ForecastPoint = components["schemas"]["ForecastPoint"];
export type ForecastReason = components["schemas"]["ForecastReason"];
export type CongestionState = components["schemas"]["CongestionState"];
export type ForecastGroupPage = components["schemas"]["GroupPage"];
export type ForecastGroup = components["schemas"]["Group"];
export type ForecastWithheld = components["schemas"]["WithheldAction"];

export interface ForecastFilters {
  group?: string;
  cursor?: string;
  limit?: number;
}

const text = z.string().check(z.minLength(1));
const day = z.iso.date();
const count = z.int().check(z.gte(0));
const figure = z.nullable(z.number());
const groupRef = z.object({
  id: z.uuid(),
  name: text,
  kind: z.enum(groupKindValues),
});
const point = z.object({ period_start: day, value: figure });

const forecastSchema = z.object({
  cell: z.object({
    id: z.int(),
    name: text,
    site: text,
    band: z.nullable(text),
    groups: z.array(groupRef),
  }),
  kpi: z.object({
    code: text,
    name: text,
    unit: text,
    direction: z.enum(forecastKpiDirectionValues),
  }),
  weeks_to_congestion: z.nullable(z.number().check(z.gte(0))),
  congestion_on: z.nullable(day),
  reason: z.nullable(z.enum(forecastReasonValues)),
  last_data_on: z.nullable(day),
  now: figure,
  limit: figure,
  change_per_week: figure,
  trend: z.object({
    grain: z.enum(forecastTrendGrainValues),
    points: z.array(point),
  }),
  projection: z.array(point),
  next_hour: z.nullable(
    z.object({
      now: z.enum(congestionStateValues),
      next: z.enum(congestionStateValues),
      hour_start: z.iso.datetime({ offset: true }),
    }),
  ),
});

export const forecastPageSchema = z.object({
  data: z.array(forecastSchema),
  next_cursor: z.nullable(text),
  total: count,
  as_of_day: z.nullable(day),
  granularity: z.enum(dataGrainValues),
  latest_load_id: z.nullable(z.uuid()),
  group: z.nullable(groupRef),
  stale: z.nullable(
    z.object({
      last_file_at: z.iso.datetime({ offset: true }),
      usual_at: z.nullable(text),
    }),
  ),
  partial: z.nullable(z.object({ missing_cells: count })),
  withheld_actions: z.array(
    z.object({
      action: text,
      code: z.enum(withheldActionCodeValues),
      reason: text,
      required_roles: z.array(text),
    }),
  ),
});

export const forecastGroupPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      kind: z.enum(groupKindValues),
      name: text,
      cell_count: count,
    }),
  ),
  next_cursor: z.nullable(text),
});
// D8's types from the contract and the Zod schemas of its two reads (D8 §6): the forecast page and the groups for the select.
