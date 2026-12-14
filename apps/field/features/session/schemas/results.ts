import { z } from "zod";

import { environmentSchema, fieldSessionSchema, TEST_ORDER } from "./session";

export const STOP_REASONS = [
  "signal_lost",
  "no_connection",
  "server_unreachable",
  "stopped_by_you",
  "timed_out",
] as const;

export const radioSummarySchema = z.object({
  cell: z.string(),
  mode: z.enum(["sa", "nsa", "lte", "unknown"]),
  rsrp: z.number().nullable(),
  rsrq: z.number().nullable(),
  sinr: z.number().nullable(),
  handover_to: z.string().nullable(),
});

export const testResultSchema = z.object({
  id: z.string(),
  point_id: z.string(),
  kind: z.enum(TEST_ORDER),
  ended_at: z.string(),
  value: z.number().nullable(),
  jitter_ms: z.number().nullable(),
  state: z.enum(["done", "stopped", "notRun"]),
  stop_reason: z.enum(STOP_REASONS).nullable(),
  radio: radioSummarySchema.nullable(),
  replaced: z.boolean(),
});

export const pointResultSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  taken_at: z.string(),
  accuracy_m: z.number(),
  distance_m: z.number(),
  results: z.array(testResultSchema),
});

export const SYNC_STEPS = [
  "waiting",
  "waitingForWifi",
  "uploading",
  "failed",
  "synced",
] as const;

export const sessionResultSchema = z.object({
  session: fieldSessionSchema,
  site_code: z.string(),
  workspace_name: z.string(),
  plan_name: z.string(),
  point_count: z.number().int().nonnegative(),
  phone: z.object({ model: z.string(), os_version: z.string() }),
  server_name: z.string().nullable(),
  battery_used_pct: z.number(),
  points: z.array(pointResultSchema),
  marked: z.array(
    z.object({
      number: z.number().int(),
      taken_at: z.string(),
      cell: z.string(),
      rsrp: z.number().nullable(),
    }),
  ),
  sync: z
    .object({ state: z.enum(SYNC_STEPS), reason: z.string().nullable() })
    .nullable(),
  environment: environmentSchema.pick({
    platform: true,
    connection: true,
    access: true,
  }),
});

export type StopReason = (typeof STOP_REASONS)[number];
export type RadioSummary = z.infer<typeof radioSummarySchema>;
export type TestResult = z.infer<typeof testResultSchema>;
export type PointResult = z.infer<typeof pointResultSchema>;
export type SyncStep = (typeof SYNC_STEPS)[number];
export type SessionResult = z.infer<typeof sessionResultSchema>;
// A test's result with the radio at the same moment, and one session's results per point with its sync state (K5 §6, K6 §6).
