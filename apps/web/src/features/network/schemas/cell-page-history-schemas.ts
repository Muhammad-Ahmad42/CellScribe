import {
  causeVerdictValues,
  cellEventKindValues,
  dataGrainValues,
  issueTriageStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  causeStateSchema,
  day,
  kpiRefSchema,
  maybeNumber,
  maybeText,
  missingReasonSchema,
  severitySchema,
} from "./cell-page-common-schemas";

export const kpiPageSchema = z.object({
  data: z.array(z.extend(kpiRefSchema, { slot: z.number() })),
  next_cursor: maybeText,
});

const pointSchema = z.object({
  day,
  hour: maybeNumber,
  value: maybeNumber,
  low: maybeNumber,
  high: maybeNumber,
  median: z.optional(maybeNumber),
  missing_reason: z.optional(missingReasonSchema),
  coverage: z.optional(
    z.nullable(z.object({ hours: z.number(), of: z.number() })),
  ),
});

export const cellSeriesSchema = z.object({
  cell_id: z.number(),
  kpi_code: z.string(),
  unit: z.string(),
  grain: z.enum(["day", "hour"]),
  points: z.array(pointSchema),
  granularity: z.optional(z.enum(dataGrainValues)),
  baseline_window_days: z.optional(maybeNumber),
  baseline_gap: z.optional(
    z.nullable(
      z.object({ days_available: z.number(), days_needed: z.number() }),
    ),
  ),
  episodes: z.optional(
    z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        started_on: day,
        network_wide: z.boolean(),
        cell_count: z.number(),
      }),
    ),
  ),
  days_loaded: z.optional(maybeNumber),
});

const causeSchema = z.object({
  code: z.string(),
  family: z.string(),
  name: z.string(),
  confidence_pct: z.number(),
  confidence_word: z.string(),
});

export const cellIssuePageSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      day,
      kpi: kpiRefSchema,
      value: maybeNumber,
      normal: maybeNumber,
      missing_reason: missingReasonSchema,
      cause: z.nullable(causeSchema),
      cause_state: causeStateSchema,
      verdict: z.nullable(
        z.object({
          verdict: z.enum(causeVerdictValues),
          right_cause: z.nullable(
            z.object({ code: z.string(), name: z.string() }),
          ),
          by: z.object({ id: z.string(), name: z.string() }),
          at: z.string(),
        }),
      ),
      severity: severitySchema,
      state: z.enum(issueTriageStateValues),
    }),
  ),
  next_cursor: maybeText,
});

export const cellEventPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      at: z.string(),
      kind: z.enum(cellEventKindValues),
      title: z.string(),
      detail: maybeText,
      source: z.string(),
      cleared_at: maybeText,
      ref: z.nullable(
        z.object({ kind: z.enum(["change", "issue"]), id: z.string() }),
      ),
    }),
  ),
  next_cursor: maybeText,
});
// The Zod shapes of D5's history reads: GET /kpis, /cells/{cellId}/series, /cells/{cellId}/issues and /cells/{cellId}/events.
