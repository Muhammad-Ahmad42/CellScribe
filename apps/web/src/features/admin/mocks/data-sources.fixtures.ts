import type {
  Source,
  SourceLastFile,
  SourcePage,
  SourceTest,
} from "../schemas/data-sources-schema";

type Mailbox = NonNullable<Source["mailbox"]>;

export const MAILBOX_SOURCE_ID = "019a6f31-3c4d-7e5f-8a6b-7c8d9e0f1a23";
export const UPLOAD_SOURCE_ID = "019a6f31-3c4d-7e5f-8a6b-7c8d9e0f1a24";
const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const AZIZ = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};

const passed: SourceTest = {
  id: "019a8d40-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  draft: false,
  state: "passed",
  step: null,
  started_at: "2026-11-12T06:40:00Z",
  finished_at: "2026-11-12T06:40:20Z",
  file_name: "KPI_NR_11Nov.xlsx",
  columns_found: 16,
  columns_mapped: 16,
  rows_read: 12082,
  rows_rejected: 0,
  cells: 956,
  days: { first: "2026-11-11", last: "2026-11-11" },
  reason: null,
};

const mailFile: SourceLastFile = {
  file_id: "019a8c38-4e65-7f76-8087-c1d2e3f4a5b6",
  name: "KPI_NR_17Nov.xlsx",
  received_at: "2026-11-18T03:12:00Z",
  uploaded_by: null,
  load_id: LOAD_ID,
  state: "loaded",
  health_score: 92,
  reason: null,
};

const box: Mailbox = {
  id: "019a6f30-2b3c-7d4e-8f5a-6b7c8d9e0f12",
  address: "kpi-reports@mail.cellscribe.example",
  kind: "routing",
  state: "connected",
  state_since: "2026-11-02T06:00:00Z",
  last_received_at: "2026-11-18T03:10:00Z",
};

const mailbox: Source = {
  id: MAILBOX_SOURCE_ID,
  kind: "mailbox",
  name: "Watched mailbox",
  state: "receiving",
  paused_at: null,
  paused_by: null,
  usual_arrival: "06:00",
  last_file: mailFile,
  last_test: passed,
  mailbox: box,
  version: 3,
  allowed_actions: ["test", "pause", "set_usual_arrival"],
  withheld_actions: [],
};

const uploads: Source = {
  ...mailbox,
  id: UPLOAD_SOURCE_ID,
  kind: "upload",
  name: "Uploads",
  state: "ready",
  usual_arrival: null,
  last_file: {
    file_id: "019a8c37-3d54-7e65-9f76-b0c1d2e3f4a5",
    name: "KPI_NR_16Nov.xlsx",
    received_at: "2026-11-16T03:12:00Z",
    uploaded_by: AZIZ,
    load_id: "019a8c36-2c43-7d54-8e65-a9b0c1d2e3f4",
    state: "loaded",
    health_score: 94,
    reason: null,
  },
  last_test: null,
  mailbox: null,
  version: 1,
  allowed_actions: ["test"],
};

const page = (data: Source[], extra: Partial<SourcePage> = {}): SourcePage => ({
  data,
  next_cursor: null,
  stale: null,
  partial: null,
  ...extra,
});

const withMailbox = (change: Partial<Source>) => [
  { ...mailbox, ...change },
  uploads,
];

export const sourcesFixtures = {
  receiving: page([mailbox, uploads]),
  waitingForFirstFile: page([
    {
      ...mailbox,
      state: "waiting",
      last_file: null,
      last_test: null,
      allowed_actions: ["pause", "set_usual_arrival"],
    },
    { ...uploads, state: "waiting", last_file: null, allowed_actions: [] },
  ]),
  late: page(
    withMailbox({
      state: "late",
      last_file: { ...mailFile, received_at: "2026-11-17T03:12:00Z" },
    }),
    { stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" } },
  ),
  paused: page(
    withMailbox({
      state: "paused",
      paused_at: "2026-11-18T04:20:00Z",
      paused_by: AZIZ,
      allowed_actions: ["test", "resume", "set_usual_arrival"],
    }),
  ),
  failing: page(
    withMailbox({
      state: "failing",
      last_file: {
        ...mailFile,
        state: "failed",
        health_score: null,
        load_id: null,
        reason: "No column holds the cell name.",
      },
    }),
  ),
  disconnected: page(
    withMailbox({
      state: "disconnected",
      mailbox: {
        ...box,
        state: "disconnected",
        state_since: "2026-11-18T02:40:00Z",
      },
    }),
  ),
  testProblems: page(
    withMailbox({
      last_test: { ...passed, state: "problems", columns_mapped: 13 },
    }),
  ),
  testFailed: page(
    withMailbox({
      last_test: {
        ...passed,
        state: "failed",
        columns_mapped: null,
        reason: {
          code: "no_cell_column",
          text: "No column holds the cell name",
        },
      },
    }),
  ),
  partial: page([mailbox, uploads], { partial: ["upload"] }),
};

export const runningTest = (step: SourceTest["step"]): SourceTest => ({
  ...passed,
  id: "019a8d40-1a2b-7c3d-8e4f-5a6b7c8d9e09",
  state: "running",
  step,
  started_at: "2026-11-18T05:40:00Z",
  finished_at: null,
  file_name: "KPI_NR_17Nov.xlsx",
});
// J7's source fixtures (J7 §6): North region's mailbox and uploads in each state, and its tests passed, failed, with problems or running.
