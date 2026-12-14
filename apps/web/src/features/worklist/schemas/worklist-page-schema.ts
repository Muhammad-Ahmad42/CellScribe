import {
  causeStateValues,
  groupRefKindValues,
  ignoredFilterValues,
  impactUnitValues,
  kpiRefBetterValues,
  missingCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  day,
  id,
  instant,
  maybeId,
  maybeNumber,
  partialMarkSchema,
  severitySchema,
  sparkSchema,
  staleMarkSchema,
} from "./common-schemas";
import { likelyCauseSchema } from "./issue-row-schema";
import { episodeTriageSchema, issueTriageSchema } from "./triage-schema";

const kpiRef = z.object({
  code: z.string(),
  name: z.string(),
  unit: z.string(),
  better: z.enum(kpiRefBetterValues),
});

const missing = z.nullable(
  z.object({ code: z.enum(missingCodeValues), text: z.string() }),
);

const figures = {
  kpi: kpiRef,
  value: maybeNumber,
  normal: maybeNumber,
  missing_reason: missing,
  trend: sparkSchema,
  cause_state: z.enum(causeStateValues),
  impact_count: maybeNumber,
  impact_unit: z.nullable(z.enum(impactUnitValues)),
  severity: severitySchema,
};

const issueRow = z.object({
  ...figures,
  kind: z.literal("issue"),
  id,
  rank: z.number(),
  cell: z.object({
    id: z.number(),
    name: z.string(),
    site: z.nullable(z.string()),
    sector: maybeNumber,
    band: z.nullable(z.string()),
  }),
  coverage: z.nullable(z.object({ hours: z.number(), of: z.number() })),
  likely_cause: z.nullable(likelyCauseSchema),
  triage: issueTriageSchema,
});

const episodeRow = z.object({
  ...figures,
  kind: z.literal("episode"),
  id,
  rank: z.number(),
  name: z.string(),
  cell_count: z.number(),
  days: z.number(),
  cause: z.nullable(
    z.object({
      code: z.string(),
      family: z.string(),
      name: z.string(),
      confidence_pct: z.number(),
      confidence_word: z.string(),
    }),
  ),
  triage: episodeTriageSchema,
});

export const worklistPageSchema = z.object({
  checked_at: instant,
  data: z.array(z.union([issueRow, episodeRow])),
  next_cursor: z.nullable(z.string()),
  prev_cursor: z.nullable(z.string()),
  total: z.number(),
  day,
  analysed_days: z.array(day),
  run_id: maybeId,
  cells_checked: maybeNumber,
  report_id: maybeId,
  group: z.nullable(
    z.object({ id, name: z.string(), kind: z.enum(groupRefKindValues) }),
  ),
  signature: z.nullable(z.object({ id, family: z.string(), name: z.string() })),
  ignored_filters: z.array(z.enum(ignoredFilterValues)),
  partial: z.nullable(
    z.extend(partialMarkSchema, { missing: z.optional(z.array(z.string())) }),
  ),
  stale: z.nullable(staleMarkSchema),
});
// The Zod shape of GET /worklist (D2 §6): ranked issue and episode rows, the day's paging, marks, analysed days and filters in force.
