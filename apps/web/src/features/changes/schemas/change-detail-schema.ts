import {
  changeDetailOriginValues,
  changeStatusValues,
  changeVerdictStateValues,
  changeVerdictValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export const maybeNumber = z.nullable(z.number());
export const maybeText = z.nullable(z.string());

export const personSchema = z.object({ id: z.string(), name: z.string() });
export const changeCellSchema = z.object({ id: z.number(), name: z.string() });

export const kpiRefSchema = z.object({
  code: z.string(),
  name: z.string(),
  unit: z.string(),
  better: z.enum(["higher", "lower"]),
});

export const acceptanceSchema = z.nullable(
  z.object({ by: personSchema, at: z.string() }),
);

export const jobSchema = z.object({ id: z.string() });

const verificationRefSchema = z.object({
  id: z.string(),
  verdict: z.enum(changeVerdictValues),
  decided_at: z.string(),
  accepted: acceptanceSchema,
});

export const changeDetailSchema = z.object({
  id: z.string(),
  summary: z.string(),
  ticket_ref: maybeText,
  status: z.enum(changeStatusValues),
  planned_at: maybeText,
  done_at: maybeText,
  window_days: z.number(),
  after_window_end: maybeText,
  cell_count: z.number(),
  cells: z.array(changeCellSchema),
  target_kpi: z.nullable(kpiRefSchema),
  verdict_state: z.nullable(z.enum(changeVerdictStateValues)),
  accepted: acceptanceSchema,
  origin: z.enum(changeDetailOriginValues),
  email_id: maybeText,
  registered_by: z.nullable(personSchema),
  registered_at: z.string(),
  rollback: maybeText,
  verifications: z.array(verificationRefSchema),
  running: z.nullable(z.object({ job: jobSchema, step: maybeText })),
});
// The Zod shape of GET /changes/{changeId} (D10 §6): the change with every cell, its rollback, its verdicts and a running comparison.
