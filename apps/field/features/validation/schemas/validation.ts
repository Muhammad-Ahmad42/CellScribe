import { z } from "zod";

export const TEST_KINDS = ["download", "upload", "latency", "web"] as const;
export const UNITS = ["Mbps", "ms", "s", "%"] as const;
export const VERDICT_STATES = [
  "waiting_for_window",
  "checking",
  "pass",
  "fail",
  "not_enough_data",
] as const;

const unitSchema = z.enum(UNITS);

const comparisonSchema = z.object({
  test: z.enum(TEST_KINDS),
  unit: unitSchema,
  before: z.number().nullable(),
  after: z.number().nullable(),
});

const pointSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  radius_m: z.number(),
  distance_m: z.number().nullable(),
  tests: z.array(comparisonSchema),
});

const changeSchema = z.object({
  id: z.string(),
  summary: z.string(),
  ticket_ref: z.string().nullable(),
  status: z.enum(["planned", "done", "cancelled"]),
  planned_at: z.string().nullable(),
  done_at: z.string().nullable(),
  after_window_end: z.string(),
  window_days: z.number().int(),
  phase: z.enum(["baseline", "validation"]),
});

const phoneSchema = z.object({ model: z.string(), os: z.string() });

const baselineSchema = z.object({
  recorded_at: z.string(),
  ended_at: z.string(),
  by_name: z.string(),
  phone: phoneSchema,
  server: z.string(),
});

const runSchema = z.object({
  session_id: z.string(),
  started_at: z.string(),
  ended_at: z.string().nullable(),
  state: z.enum(["recording", "saved", "synced"]),
  synced_at: z.string().nullable(),
  server: z.string(),
});

export const validationSchema = z.object({
  visit_id: z.string(),
  site: z.string(),
  phone: phoneSchema,
  can_record: z.boolean(),
  change: changeSchema.nullable(),
  points: z.array(pointSchema),
  baseline: baselineSchema.nullable(),
  run: runSchema.nullable(),
});

const fieldPointSchema = z.object({
  name: z.string(),
  test: z.enum(TEST_KINDS),
  unit: unitSchema,
  before: z.number().nullable(),
  after: z.number().nullable(),
  difference: z.number().nullable(),
});

export const verdictSchema = z.object({
  state: z.enum(VERDICT_STATES),
  decided_at: z.string().nullable(),
  target: z
    .object({
      kpi_name: z.string(),
      before: z.number(),
      after: z.number(),
      unit: unitSchema,
      result: z.enum(["improved", "unchanged", "worse"]),
    })
    .nullable(),
  guards: z
    .object({ held: z.number().int(), worse_beyond: z.number().int() })
    .nullable(),
  field_joined: z.boolean(),
  field_result: z.object({ points: z.array(fieldPointSchema) }).nullable(),
});

export const lastVerdictSchema = z.object({
  verdict: verdictSchema,
  read_at: z.string(),
});

export type TestKind = (typeof TEST_KINDS)[number];
export type Unit = (typeof UNITS)[number];
export type Validation = z.infer<typeof validationSchema>;
export type ValidationChange = z.infer<typeof changeSchema>;
export type ValidationPoint = z.infer<typeof pointSchema>;
export type TestComparison = z.infer<typeof comparisonSchema>;
export type Baseline = z.infer<typeof baselineSchema>;
export type ValidationRun = z.infer<typeof runSchema>;
export type Verdict = z.infer<typeof verdictSchema>;
export type FieldPoint = z.infer<typeof fieldPointSchema>;
export type LastVerdict = z.infer<typeof lastVerdictSchema>;
// K7's shapes: the change, its baseline points and run as the phone keeps them, and the verdict the API returns.
