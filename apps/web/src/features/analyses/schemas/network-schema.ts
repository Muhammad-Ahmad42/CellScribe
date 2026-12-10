import {
  type components,
  kpiSummaryDataComparisonKindValues,
  severityValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  daySchema,
  instantSchema,
  sparkSchema,
  textSchema,
} from "./marks-schema";

export type KpiSummary = components["schemas"]["KpiSummary"];
export type KeyKpi = KpiSummary["data"][number];
export type NetworkHealth = components["schemas"]["NetworkHealth"];
export type HealthGroup = NetworkHealth["groups"][number];

export const kpiSummarySchema = z.object({
  checked_at: instantSchema,
  day: daySchema,
  data: z.array(
    z.object({
      kpi_code: z.string().check(z.regex(/^[a-z0-9]+(?:_[a-z0-9]+)*$/)),
      kpi_name: textSchema,
      value: z.nullable(z.number()),
      unit: textSchema,
      comparison: z.object({
        kind: z.enum(kpiSummaryDataComparisonKindValues),
        value: z.number(),
      }),
      severity: z.nullable(z.enum(severityValues)),
      trend: sparkSchema,
    }),
  ),
});

export const networkHealthSchema = z.object({
  checked_at: instantSchema,
  from: daySchema,
  to: daySchema,
  groups: z.array(
    z.object({
      id: z.uuid(),
      name: textSchema,
      days: z.array(
        z.object({
          day: daySchema,
          level: z.nullable(z.int().check(z.gte(0), z.lte(3))),
          critical: z.boolean(),
        }),
      ),
    }),
  ),
});
// The Zod schemas of getKpiSummary and getNetworkHealth (D1 §6, V1): key KPIs, groups by day, and the server's checked_at.
