import {
  type components,
  healthPartMetaStatusValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ManagerOverview = components["schemas"]["ManagerOverview"];
export type AvailabilityFigure = components["schemas"]["AvailabilityFigure"];
export type IssueCountFigures = components["schemas"]["IssueCountFigures"];
export type ImpactFigures = components["schemas"]["ImpactFigures"];
export type ImpactCount = components["schemas"]["manager-overview_ImpactCount"];
export type MissingReason = components["schemas"]["MissingReason"];
export type OverviewPartName = "availability" | "issues" | "impact";

const text = () => z.string().check(z.minLength(1));
const series = () => z.array(z.nullable(z.number()));
const reason = () => z.nullable(z.looseObject({ code: text(), text: text() }));

const part = <T extends z.ZodMiniType>(value: T) =>
  z.looseObject({
    status: z.enum(healthPartMetaStatusValues),
    checked_at: text(),
    trace_id: z.nullable(text()),
    value: z.nullable(value),
  });

const impactCount = z.looseObject({
  count: z.nullable(z.number()),
  missing_reason: reason(),
  line: text(),
  trend: series(),
});

export const managerOverviewSchema = z.looseObject({
  day: z.nullable(text()),
  workspace_name: text(),
  days: z.array(text()),
  window_days: z.literal(14),
  availability: part(
    z.looseObject({
      kpi: z.looseObject({ code: text(), name: text(), unit: text() }),
      value: z.nullable(z.number()),
      missing_reason: reason(),
      target: z.nullable(z.number()),
      below_target: z.boolean(),
      trend: series(),
    }),
  ),
  issues: part(
    z.looseObject({
      critical: z.number(),
      major: z.number(),
      total: z.number(),
      trend_critical: series(),
      trend_major: series(),
    }),
  ),
  impact: part(
    z.looseObject({
      users: impactCount,
      attempts: impactCount,
      basis: z.nullable(z.string()),
    }),
  ),
  partial: z.nullable(
    z.looseObject({
      files_loaded: z.number(),
      files_expected: z.number(),
      load_id: text(),
    }),
  ),
  stale: z.nullable(
    z.looseObject({ last_file_at: text(), usual_at: z.nullable(text()) }),
  ),
  checked_at: text(),
});
// H1's composed read from the contract (H1 §6): three parts that each load or fail alone; Zod for the live answer.
