import { z } from "zod";

export const SESSION_STATES = [
  "recording",
  "paused",
  "stopped",
  "saved",
  "synced",
] as const;
export const TEST_ORDER = ["latency", "download", "upload", "web"] as const;

export const fieldSessionSchema = z.object({
  id: z.string(),
  visit_id: z.string(),
  state: z.enum(SESSION_STATES),
  started_at: z.string(),
  stopped_at: z.string().nullable(),
  synced_at: z.string().nullable(),
  samples: z.number().int().nonnegative(),
  marked: z.number().int().nonnegative(),
});

export const environmentSchema = z.object({
  platform: z.enum(["android", "ios"]),
  location: z.enum(["granted", "ask", "refused", "approximate", "off"]),
  phone_state: z.enum(["granted", "ask", "refused"]),
  notifications: z.boolean(),
  connection: z.enum(["online", "offline"]),
  battery_start_pct: z.number(),
  battery_pct: z.number(),
  battery_saver: z.boolean(),
  moving: z.boolean(),
  accuracy_m: z.number(),
  phone: z.object({ model: z.string(), os_version: z.string() }),
  server: z
    .object({
      name: z.string(),
      state: z.enum(["ok", "expired", "unreachable"]),
    })
    .nullable(),
  access: z.enum(["ok", "changed", "viewOnly"]),
});

export const testPointSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  distance_m: z.number(),
  radius_m: z.number(),
});

export const visitContextSchema = z.object({
  visit_id: z.string(),
  site_code: z.string(),
  workspace_name: z.string(),
  plan: z
    .object({
      name: z.string(),
      mode: z.enum(["points", "route"]),
      tests: z.array(z.enum(TEST_ORDER)),
    })
    .nullable(),
  points: z.array(testPointSchema),
  open_issue: z
    .object({
      cell: z.string(),
      kpi_name: z.string(),
      severity: z.enum(["critical", "major", "minor"]),
    })
    .nullable(),
  session: fieldSessionSchema.nullable(),
  environment: environmentSchema,
});

export type SessionState = (typeof SESSION_STATES)[number];
export type TestKind = (typeof TEST_ORDER)[number];
export type FieldSession = z.infer<typeof fieldSessionSchema>;
export type Environment = z.infer<typeof environmentSchema>;
export type TestPoint = z.infer<typeof testPointSchema>;
export type VisitContext = z.infer<typeof visitContextSchema>;
// The field session and what K4 and K5 read with it: the visit's plan and points, and the phone's permissions, battery and server.
