import { runKindValues, runStateValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  bandSchema,
  day,
  id,
  maybeId,
  maybeNumber,
  maybeText,
  partialMarkSchema,
  severitySchema,
  staleMarkSchema,
  withheldActionSchema,
} from "./common-schemas";
import { causeActions } from "./issue-row-schema";

const impactCountSchema = z.object({
  value: maybeNumber,
  missing_reason: maybeText,
});

export const causeLabelSchema = z.object({
  cause_code: z.string(),
  verdict: z.enum(["accepted", "rejected", "not_sure"]),
  right_cause_code: z.nullable(z.string()),
  by_name: z.string(),
  by_you: z.boolean(),
  at: z.iso.datetime({ offset: true }),
});

const causeSchema = z.object({
  code: z.string(),
  family: z.string(),
  name: z.string(),
  line: z.string(),
  confidence_pct: z.number(),
  confidence_word: z.string(),
  signature_id: maybeId,
  label: z.nullable(causeLabelSchema),
  allowed_actions: causeActions,
  withheld_actions: z.array(withheldActionSchema),
});

const evidenceSchema = z.object({
  side: z.enum(["for", "against"]),
  text: z.string(),
  sources: z.array(
    z.object({
      fact_id: z.string(),
      file: z.string(),
      first_row: z.number(),
      row_count: z.number(),
    }),
  ),
});

const signatureSchema = z.object({
  id,
  family: z.string(),
  name: z.string(),
  fired_cells_today: z.number(),
  fired_90d: z.number(),
  conditions: z.array(
    z.object({
      kpi_name: z.string(),
      condition: z.string(),
      value: maybeNumber,
      unit: z.string(),
      met: z.boolean(),
    }),
  ),
});

export const issueSchema = z.object({
  id,
  cell: z.object({
    id: z.number(),
    name: z.string(),
    site: maybeText,
    sector: maybeNumber,
    band: maybeText,
  }),
  kpi: z.object({
    code: z.string(),
    name: z.string(),
    unit: z.string(),
    better: z.enum(["higher", "lower"]),
  }),
  day,
  run: z.object({
    id,
    kind: z.enum(runKindValues),
    day,
    state: z.enum(runStateValues),
    superseded_by: maybeId,
  }),
  value: maybeNumber,
  normal: maybeNumber,
  band: z.nullable(bandSchema),
  gap: maybeNumber,
  lowest_in_days: maybeNumber,
  baseline_window_days: maybeNumber,
  coverage: z.nullable(z.object({ hours: z.number(), of: z.number() })),
  partial: z.nullable(partialMarkSchema),
  stale: z.nullable(staleMarkSchema),
  severity: severitySchema,
  severity_reason: z.string(),
  impact: z.object({
    failed: impactCountSchema,
    attempts: impactCountSchema,
    users: impactCountSchema,
    attempt_noun: z.string(),
    user_note: maybeText,
  }),
  episode: z.nullable(
    z.object({
      id,
      name: z.string(),
      started_on: day,
      network_wide: z.boolean(),
      cell_count: z.number(),
    }),
  ),
  causes: z.array(causeSchema),
  not_enough_data: z.nullable(z.object({ reason: z.string(), load_id: id })),
  evidence: z.array(evidenceSchema),
  signature: z.nullable(signatureSchema),
  note_id: maybeId,
});
// The Zod shape of GET /issues/{issueId} (D4): the cell, KPI, figures, impact, episode, causes, evidence and the signature that fired.
