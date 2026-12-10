import {
  causeStateValues,
  groupRefKindValues,
  impactUnitValues,
  kpiRefBetterValues,
  missingCodeValues,
  runKindValues,
  runStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  day,
  id,
  instant,
  maybeId,
  maybeNumber,
  maybeText,
  severitySchema,
  staleMarkSchema,
  withheldActionSchema,
} from "./common-schemas";

const kpiRef = z.object({
  code: z.string(),
  name: z.string(),
  unit: z.string(),
  better: z.enum(kpiRefBetterValues),
});

const missingReason = z.nullable(
  z.object({ code: z.enum(missingCodeValues), text: z.string() }),
);

const partialMark = z.object({
  files_loaded: z.number(),
  files_expected: z.number(),
  load_id: id,
  missing: z.optional(z.array(z.string())),
});

export const episodeDetailSchema = z.object({
  id,
  name: z.string(),
  severity: severitySchema,
  started_on: day,
  ended_on: maybeText,
  started_at: z.nullable(instant),
  cell_count: z.number(),
  site_count: z.number(),
  kpis: z.array(z.extend(kpiRef, { cell_count: z.number() })),
  groups: z.array(
    z.object({ id, name: z.string(), kind: z.enum(groupRefKindValues) }),
  ),
  impact: z.array(
    z.object({
      kpi_code: z.string(),
      count: maybeNumber,
      unit: z.enum(impactUnitValues),
    }),
  ),
  cause: z.nullable(
    z.object({
      code: z.string(),
      family: z.string(),
      name: z.string(),
      confidence_pct: z.number(),
      confidence_word: z.string(),
    }),
  ),
  cause_state: z.enum(causeStateValues),
  load_id: maybeId,
  run: z.object({
    id,
    kind: z.enum(runKindValues),
    day,
    state: z.enum(runStateValues),
    superseded_by: maybeId,
  }),
  partial: z.nullable(partialMark),
  stale: z.nullable(staleMarkSchema),
});

const range = z.object({ low: z.number(), high: z.number() });

export const episodeSeriesSchema = z.object({
  episode_id: id,
  kpi: kpiRef,
  cell_count: z.number(),
  normal: z.nullable(z.extend(range, { median: z.number() })),
  points: z.array(
    z.object({
      day,
      value: maybeNumber,
      low: maybeNumber,
      high: maybeNumber,
      coverage: z.nullable(z.object({ hours: z.number(), of: z.number() })),
      missing_reason: missingReason,
    }),
  ),
});

export const episodeCellPageSchema = z.object({
  data: z.array(
    z.object({
      issue_id: id,
      cell: z.object({
        id: z.number(),
        name: z.string(),
        site: z.string(),
        sector: maybeNumber,
        band: maybeText,
      }),
      kpi: kpiRef,
      value: maybeNumber,
      normal: maybeNumber,
      missing_reason: missingReason,
      impact_count: maybeNumber,
      impact_unit: z.nullable(z.enum(impactUnitValues)),
      severity: severitySchema,
    }),
  ),
  next_cursor: maybeText,
  total: z.number(),
  withheld_actions: z.array(withheldActionSchema),
});
// The Zod shapes of D3's three reads (D3 §6): GET /episodes/{episodeId}, its /series and its /cells.
