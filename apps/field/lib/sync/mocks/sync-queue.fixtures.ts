import type { FailedItem, SyncQueue, WaitingSession } from "../queue-schema";

const READ_AT = "2026-11-18T05:40:00Z";

const site0614: WaitingSession = {
  session_id: "019a93c1-5e2f-7a10-9b3c-4d5e6f708192",
  visit_id: "019a8f02-1c3d-7e4f-8a5b-6c7d8e9f0a14",
  visit_label: "Site 0614",
  plan_name: "Standard test",
  started_at: "2026-11-17T13:35:00Z",
  ended_at: "2026-11-17T14:07:00Z",
  samples_waiting: 1240,
  results_waiting: 8,
  bytes_waiting: 1_300_000,
  state: "queued",
  progress: null,
  server_count: null,
};

const refusedSamples: FailedItem = {
  item_id: "019a95d2-7a1b-7c2d-8e3f-405162738495",
  session_id: site0614.session_id,
  visit_label: "Site 0614",
  kind: "samples",
  range: { from: 601, to: 800 },
  status: 422,
  detail:
    "The server refused these samples: their times fall outside the session.",
  trace_id: "7c1e9a04b2d34f5e8a6b0c9d1e2f3a4b",
  failed_at: "2026-11-18T05:31:00Z",
};

const waiting: SyncQueue = {
  read_at: READ_AT,
  waiting: [site0614],
  others: [],
  failed: [],
  last_contact_at: "2026-11-18T05:12:00Z",
};

export const syncQueueFixtures = {
  waiting,
  uploading: {
    ...waiting,
    waiting: [
      {
        ...site0614,
        state: "uploading",
        progress: {
          samples_sent: 600,
          samples_total: 1240,
          results_sent: 0,
          results_total: 8,
        },
      },
    ],
  },
  incomplete: {
    ...waiting,
    waiting: [
      {
        ...site0614,
        state: "incomplete",
        server_count: { kind: "samples", expected: 1240, received: 1000 },
      },
    ],
  },
  failed: {
    ...waiting,
    waiting: [],
    failed: [refusedSamples],
    last_contact_at: "2026-11-18T05:31:00Z",
  },
  allSynced: {
    ...waiting,
    waiting: [],
    last_contact_at: "2026-11-18T05:31:00Z",
  },
  neglected: {
    ...waiting,
    others: [
      {
        item_id: "019a94a0-2b3c-7d4e-8f5a-6b7c8d9e0f11",
        kind: "visit_finish",
        visit_label: "Site 0614",
        bytes: 640,
      },
    ],
    last_contact_at: "2026-11-15T05:12:00Z",
  },
} satisfies Record<string, SyncQueue>;
// K8 queue fixtures: Site 0614's session waiting, uploading, incomplete and refused, all synced, and a silent phone with a finished visit.
