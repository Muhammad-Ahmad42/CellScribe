import {
  changeVerdictValues,
  fieldPointResultTestValues,
  fieldPointResultUnitValues,
  verificationAllowed_actionsValues,
  verificationKpiKindValues,
  verificationKpiRoleValues,
  verificationKpiSamplesUnitValues,
  verificationKpiTestValues,
  verificationResultValues,
  verificationSeriesPointsWindowValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  acceptanceSchema,
  changeCellSchema,
  jobSchema,
  kpiRefSchema,
  maybeNumber,
  maybeText,
  personSchema,
} from "./change-detail-schema";

const resultSchema = z.enum(verificationResultValues);
const rangeSchema = z.object({ from: z.string(), to: z.string() });

const kpiSchema = z.object({
  kpi: kpiRefSchema,
  kind: z.enum(verificationKpiKindValues),
  role: z.enum(verificationKpiRoleValues),
  before: maybeNumber,
  after: maybeNumber,
  difference: maybeNumber,
  difference_unit: z.string(),
  test: z.enum(verificationKpiTestValues),
  p_value: maybeNumber,
  samples: z.object({
    before: z.number(),
    after: z.number(),
    unit: z.enum(verificationKpiSamplesUnitValues),
  }),
  result: resultSchema,
});

const cellSchema = z.object({
  cell: changeCellSchema,
  kpi_code: z.string(),
  before: maybeNumber,
  after: maybeNumber,
  difference: maybeNumber,
  result: resultSchema,
});

const seriesSchema = z.object({
  kpi_code: z.string(),
  before_average: maybeNumber,
  points: z.array(
    z.object({
      period_start: z.string(),
      value: maybeNumber,
      window: z.enum(verificationSeriesPointsWindowValues),
    }),
  ),
});

const sessionSchema = z.object({
  id: z.string(),
  at: z.string(),
  by: personSchema,
});

const fieldSchema = z.object({
  before_session: sessionSchema,
  after_session: sessionSchema,
  points: z.array(
    z.object({
      point: z.string(),
      test: z.enum(fieldPointResultTestValues),
      before: maybeNumber,
      after: maybeNumber,
      difference: maybeNumber,
      unit: z.enum(fieldPointResultUnitValues),
    }),
  ),
});

const withheldSchema = z.object({
  action: z.string(),
  code: z.enum(withheldActionCodeValues),
  reason: z.string(),
  required_roles: z.array(z.string()),
});

export const verificationSchema = z.object({
  id: z.string(),
  change_id: z.string(),
  verdict: z.enum(changeVerdictValues),
  decided_at: z.string(),
  latest: z.boolean(),
  before_range: rangeSchema,
  after_range: rangeSchema,
  confidence: z.nullable(
    z.object({ pct: z.number(), word: z.string(), basis: maybeText }),
  ),
  kpis: z.array(kpiSchema),
  cells: z.array(cellSchema),
  series: z.array(seriesSchema),
  counts: z.object({
    kpis: z.number(),
    kpis_not_enough_data: z.number(),
    guards: z.number(),
    guards_within_tolerance: z.number(),
    guards_beyond_tolerance: z.number(),
  }),
  field_result: z.nullable(fieldSchema),
  accepted: acceptanceSchema,
  partial: z.nullable(z.object({ missing_hours: z.number() })),
  allowed_actions: z.array(z.enum(verificationAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
  version: z.number(),
});

export const rerunAcceptedSchema = z.object({
  change_id: z.string(),
  job: jobSchema,
});
// The Zod shapes of GET /verifications/{id}, its acceptance's answer, and the 202 of POST /changes/{changeId}/verifications (D10 §6).
