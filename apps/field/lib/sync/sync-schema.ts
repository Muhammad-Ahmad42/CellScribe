import { z } from "zod";

export const SYNC_STATES = [
  "synced",
  "waiting",
  "waitingForWifi",
  "syncing",
  "offline",
  "failed",
  "stopped",
] as const;

export const syncSummarySchema = z.object({
  state: z.enum(SYNC_STATES),
  last_synced_at: z.string().nullable(),
  next_try_at: z.string().nullable(),
  waiting_count: z.number().int().nonnegative(),
  failed_count: z.number().int().nonnegative(),
  wifi_only: z.boolean(),
  connection: z.enum(["wifi", "cellular", "none"]),
  space_left_bytes: z.number().int().nonnegative().nullable(),
});

export type SyncState = (typeof SYNC_STATES)[number];
export type SyncSummary = z.infer<typeof syncSummarySchema>;
// The phone's sync summary that K2, K3, K8, K9 and the tab bar share (K8-Q1).
