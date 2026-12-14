import type { SyncSummary } from "../sync-schema";

const waiting: SyncSummary = {
  state: "waitingForWifi",
  last_synced_at: "2026-11-18T05:12:00Z",
  next_try_at: null,
  waiting_count: 1,
  failed_count: 0,
  wifi_only: true,
  connection: "cellular",
  space_left_bytes: 12_400_000_000,
};

export const syncFixtures = {
  waiting,
  uploading: {
    ...waiting,
    state: "syncing",
    wifi_only: false,
    connection: "wifi",
  },
  failed: {
    ...waiting,
    state: "failed",
    waiting_count: 0,
    failed_count: 1,
    wifi_only: false,
    last_synced_at: "2026-11-18T05:31:00Z",
    next_try_at: "2026-11-18T05:41:00Z",
  },
  allSynced: {
    ...waiting,
    state: "synced",
    waiting_count: 0,
    wifi_only: false,
    last_synced_at: "2026-11-18T05:31:00Z",
  },
  offline: { ...waiting, state: "offline", connection: "none" },
  stopped: { ...waiting, state: "stopped" },
  lowStorage: { ...waiting, space_left_bytes: 150_000_000 },
} satisfies Record<string, SyncSummary>;
// Sync summary fixtures: one session waiting for Wi-Fi by default, then uploading, failed, all synced, offline, stopped and low storage.
