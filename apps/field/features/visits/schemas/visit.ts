import { z } from "zod";

export const VISIT_KINDS = ["issue", "complaint", "change", "site"] as const;
export const VISIT_STATES = ["assigned", "in_progress", "done"] as const;

const openIssueSchema = z.object({
  severity: z.enum(["critical", "major", "minor"]),
  kpi_name: z.string(),
  day: z.string(),
  severity_reason: z.string(),
});

const cellSchema = z.object({
  id: z.string(),
  name: z.string(),
  sector: z.number().int(),
  band: z.string(),
  pci: z.number().int(),
  azimuth_deg: z.number().nullable(),
  open_issue: openIssueSchema.nullable(),
});

const pointSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  label: z.string(),
  east: z.number(),
  north: z.number(),
  tested_at: z.string().nullable(),
});

const planSchema = z.object({
  id: z.string(),
  name: z.string(),
  tests: z.array(z.enum(["download", "upload", "latency", "web"])),
  mode: z.enum(["points", "route"]),
  points: z.array(pointSchema),
  route_length_m: z.number().nullable(),
});

const complaintSchema = z.object({
  place: z.string(),
  summary: z.string(),
  from_day: z.string(),
  to_day: z.string(),
  received_at: z.string(),
});

const changeSchema = z.object({
  id: z.string(),
  summary: z.string(),
  ticket_ref: z.string().nullable(),
  done_at: z.string(),
  phase: z.enum(["baseline", "validation"]),
  baseline: z
    .object({
      recorded_at: z.string(),
      by_name: z.string(),
      point_count: z.number().int(),
    })
    .nullable(),
});

const sessionSchema = z.object({
  id: z.string(),
  started_at: z.string(),
  ended_at: z.string(),
  plan_name: z.string(),
  sync_state: z.enum(["saved", "waiting", "synced", "failed"]),
});

export const visitSchema = z.object({
  id: z.string(),
  site: z.object({ code: z.string() }),
  due_at: z.string(),
  kind: z.enum(VISIT_KINDS),
  reason: z.string(),
  state: z.enum(VISIT_STATES),
  finished_at: z.string().nullable(),
  cells: z.array(cellSchema).min(1),
  complaint: complaintSchema.nullable(),
  change: changeSchema.nullable(),
  plan: planSchema.nullable(),
  sessions: z.array(sessionSchema),
  allowed_actions: z.array(z.enum(["record", "finish"])),
  map_tiles: z.enum(["ready", "missing"]),
});

export const downloadSchema = z.object({
  cursor: z.string().nullable(),
  last_download_at: z.string().nullable(),
});

export const todayVisitsSchema = z.object({
  as_of: z.string(),
  visits: z.array(visitSchema),
  download: downloadSchema,
});

export const DOWNLOAD_STEPS = ["visits", "plans", "cells"] as const;
export type DownloadStep = (typeof DOWNLOAD_STEPS)[number];
export type StepState = "waiting" | "done" | "failed";

export type Visit = z.infer<typeof visitSchema>;
export type VisitCell = Visit["cells"][number];
export type VisitPoint = z.infer<typeof pointSchema>;
export type VisitPlan = z.infer<typeof planSchema>;
export type VisitSession = Visit["sessions"][number];
export type VisitChange = z.infer<typeof changeSchema>;
export type VisitComplaint = z.infer<typeof complaintSchema>;
export type TodayVisits = z.infer<typeof todayVisitsSchema>;
// The phone's visit as K2 and K3 read it from the local store, with its cells, plan, points, sessions and the download state.
