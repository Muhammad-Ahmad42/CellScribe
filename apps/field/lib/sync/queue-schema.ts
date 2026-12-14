import { z } from "zod";

export const progressSchema = z.object({
  samples_sent: z.number().int().nonnegative(),
  samples_total: z.number().int().nonnegative(),
  results_sent: z.number().int().nonnegative(),
  results_total: z.number().int().nonnegative(),
});

export const serverCountSchema = z.object({
  kind: z.enum(["samples", "results"]),
  expected: z.number().int().nonnegative(),
  received: z.number().int().nonnegative(),
});

export const waitingSessionSchema = z.object({
  session_id: z.string(),
  visit_id: z.string(),
  visit_label: z.string(),
  plan_name: z.string(),
  started_at: z.string(),
  ended_at: z.string(),
  samples_waiting: z.number().int().nonnegative(),
  results_waiting: z.number().int().nonnegative(),
  bytes_waiting: z.number().int().nonnegative(),
  state: z.enum(["queued", "uploading", "incomplete"]),
  progress: progressSchema.nullable(),
  server_count: serverCountSchema.nullable(),
});

export const otherItemSchema = z.object({
  item_id: z.string(),
  kind: z.enum(["visit_finish", "photos"]),
  visit_label: z.string(),
  bytes: z.number().int().nonnegative(),
});

export const failedItemSchema = z.object({
  item_id: z.string(),
  session_id: z.string(),
  visit_label: z.string(),
  kind: z.enum(["session", "samples", "results", "visit_finish"]),
  range: z.object({ from: z.number().int(), to: z.number().int() }).nullable(),
  status: z.number().int(),
  detail: z.string(),
  trace_id: z.string(),
  failed_at: z.string(),
});

export const syncQueueSchema = z.object({
  read_at: z.string(),
  waiting: z.array(waitingSessionSchema),
  others: z.array(otherItemSchema),
  failed: z.array(failedItemSchema),
  last_contact_at: z.string().nullable(),
});

export type UploadProgress = z.infer<typeof progressSchema>;
export type ServerCount = z.infer<typeof serverCountSchema>;
export type WaitingSession = z.infer<typeof waitingSessionSchema>;
export type OtherItem = z.infer<typeof otherItemSchema>;
export type FailedItem = z.infer<typeof failedItemSchema>;
export type SyncQueue = z.infer<typeof syncQueueSchema>;
// K8's queue on the phone: waiting sessions with their progress and server counts, other items, failed items and the last contact.
