import type { Source, SourcePage } from "../schemas/column-map-schema";

export const MAILBOX_SOURCE = "019a6f31-3c4d-7e5f-8a6b-7c8d9e0f1a23";
export const UPLOADS_SOURCE = "019a6f32-4d5e-7f6a-8b7c-8d9e0f1a2b34";
export const LAST_FILE = "019a8c38-4e65-7f76-8087-c1d2e3f4a5b6";
export const NEW_FILE = "019a8d41-2b3c-7d4e-8f5a-6b7c8d9e0f12";

const mailbox: Source = {
  id: MAILBOX_SOURCE,
  kind: "mailbox",
  name: "Watched mailbox",
  state: "receiving",
  paused_at: null,
  paused_by: null,
  usual_arrival: "06:00",
  last_file: {
    file_id: LAST_FILE,
    name: "KPI_NR_17Nov.xlsx",
    received_at: "2026-11-18T03:12:00Z",
    uploaded_by: null,
    load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
    state: "loaded",
    health_score: 92,
    reason: null,
  },
  last_test: null,
  mailbox: null,
  version: 3,
  allowed_actions: ["test", "pause", "set_usual_arrival"],
  withheld_actions: [],
};

const uploads: Source = {
  ...mailbox,
  id: UPLOADS_SOURCE,
  kind: "upload",
  name: "Uploads",
  state: "waiting",
  usual_arrival: null,
  last_file: null,
  version: 1,
  allowed_actions: [],
};

export const fileFormatsSourcesFixtures = {
  receiving: {
    data: [mailbox, uploads],
    next_cursor: null,
    stale: null,
    partial: null,
  },
} satisfies Record<string, SourcePage>;
// Mock only: J8's tabs, J7's two sources (the watched mailbox with its last file, and uploads with none yet), as GET /sources answers.
