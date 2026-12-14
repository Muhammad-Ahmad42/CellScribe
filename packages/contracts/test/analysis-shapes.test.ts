import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];
type Accepts<T, V> = [V] extends [T] ? true : false;

const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const LOAD = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

const adHoc = {
  id: "019a8d10-3c4b-7a5e-9f60-1b2c3d4e5f60",
  kind: "ad_hoc",
  day: "2026-11-18",
  trigger: "manual",
  scope: { cells: "group", group_name: "North cluster", cell_count: 214, kpi_count: 3 },
  started_at: "2026-11-18T05:20:00Z",
  finished_at: null,
  state: "running",
  file_count: 4,
  health_score: null,
  health_missing: { code: "not_scored_yet", text: "Not scored yet" },
  issue_counts: null,
  issues_missing: { code: "not_ranked_yet", text: "Not ranked yet" },
  superseded_by: null,
  superseded_by_started_at: null,
  partial: null,
} satisfies Schemas["RunListItem"];

const fromDataHealth = {
  first_day: "2026-11-17",
  last_day: "2026-11-17",
  cells: { kind: "all" },
  excluded_cell_ids: [4107, 4233],
  kpi_slots: null,
} satisfies Schemas["RunRequest"];

const chosenCells = { kind: "list", names: ["NR_0412_2", "NR_0415_1"] } satisfies Schemas["RunCells"];

const unknownCells = {
  type: "/problems/validation",
  title: "The request is not valid",
  status: 422,
  errors: [{ pointer: "/cells/names", detail: "These cells aren't in this workspace: NR_9999_1", code: "unknown_cells" }],
} satisfies Schemas["Problem"];

const failedStep = {
  key: "find_causes",
  state: "failed",
  started_at: "2026-11-18T03:21:00Z",
  finished_at: "2026-11-18T03:24:00Z",
  done_by_load: false,
  figure: null,
  warnings: [],
  reason: {
    code: "attempts_exhausted",
    text: "This step stopped after 3 attempts.",
    file_name: null,
    load_id: null,
    rows_rejected: null,
    attempts: 3,
    trace_id: TRACE,
  },
} satisfies Schemas["RunStep"];

const started = {
  runs: [{ id: adHoc.id, day: "2026-11-18", job: { id: "1843" } }],
  job: { id: "1843" },
} satisfies Schemas["RunsStarted"];

const duplicate = {
  type: "/problems/duplicate-file",
  title: "Already loaded",
  status: 409,
  existing: {
    file_id: "019a8778-2a3b-7c4d-8e5f-6a7b8c9d0e1f",
    name: "KPI_NR_16Nov.xlsx",
    loaded_at: "2026-11-17T03:12:00Z",
    load_id: "019a8779-3b4c-7d5e-9f60-7b8c9d0e1f2a",
  },
} satisfies Schemas["DuplicateFileProblem"];

const limits = {
  media_types: ["text/csv", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  max_bytes: 50000000,
  max_files: 10,
} satisfies Schemas["UploadLimits"];

const notReceived = {
  load_id: null,
  file_id: null,
  file_name: "KPI_NR_17Nov_throughput.csv",
  via: null,
  received_at: null,
  usual_at: "06:00",
  expected_by: "2026-11-18T03:30:00Z",
  rows_read: null,
  rows_rejected: null,
  slash_zero: null,
  nil: null,
  health_score: null,
  state: "not_received",
  step: null,
  replaced_at: null,
  replaced_by_name: null,
  duplicate_of: null,
} satisfies Schemas["LoadFile"];

const rejected = {
  row: 418,
  column: "DL throughput",
  reason: { code: "unknown_cell", text: "The cell name is missing" },
} satisfies Schemas["RejectedRow"];

const loadedDay = {
  day: "2026-11-17",
  file_count: 4,
  cells_reported: 944,
  cells_expected: 956,
  health_score: 92,
  run: { id: RUN, state: "done" },
} satisfies Schemas["LoadDay"];

type RunsQuery = NonNullable<operations["listRuns"]["parameters"]["query"]>;
type StartHeaders = operations["startRuns"]["parameters"]["header"];
type CancelHeaders = operations["cancelRun"]["parameters"]["header"];
type UploadBody = operations["uploadFile"]["requestBody"]["content"]["multipart/form-data"];

const filters: RunsQuery = { state: "running", trigger: ["schedule", "manual"], day: "2026-11-17" };
const startHeaders: StartHeaders = { "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b" };
const cancelHeaders: CancelHeaders = { "Idempotency-Key": "8a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d" };
const replacement = { file: "", replaces_load_id: LOAD } satisfies UploadBody;

const groupNeedsItsId: Accepts<Schemas["RunCells"], { kind: "group" }> = false;
const limitIsFixed: Accepts<Schemas["UploadLimits"]["max_bytes"], 1000> = false;
const codeNeedsItsText: Accepts<Schemas["MissingReason"], { code: "not_scored_yet" }> = false;

describe("the generated shapes of E1 to E5", () => {
  it("type E1's rows with a dash and its reason for each missing figure", () => {
    expect(adHoc.health_score).toBeNull();
    expect(adHoc.health_missing.code).toBe("not_scored_yet");
    expect(adHoc.issues_missing.text).toBe("Not ranked yet");
    expect(codeNeedsItsText).toBe(false);
  });

  it("filter E1 by one state, several triggers and a day", () => {
    expect(filters.trigger).toEqual(["schedule", "manual"]);
  });

  it("start a run on all cells, a group or named cells, a group only with its ID", () => {
    expect(fromDataHealth.cells.kind).toBe("all");
    expect(chosenCells.names).toHaveLength(2);
    expect(groupNeedsItsId).toBe(false);
    expect(startHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("point a refused start at its field with a code", () => {
    expect(unknownCells.errors[0]?.code).toBe("unknown_cells");
  });

  it("answer a start with its runs and a job link", () => {
    expect(started.runs[0]?.id).toBe(adHoc.id);
    expect(started.runs[0]?.job.id).toMatch(/^[0-9]+$/);
    expect(started.job.id).toMatch(/^[0-9]+$/);
  });

  it("type E5's failed step with its reason, and cancel with its key", () => {
    expect(failedStep.reason.attempts).toBe(3);
    expect(cancelHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("type E3's upload and the duplicate's earlier file and load", () => {
    expect(replacement.replaces_load_id).toBe(LOAD);
    expect(duplicate.existing.load_id).not.toBeNull();
  });

  it("publish the upload limits as constants, in decimal MB (P63; P236)", () => {
    expect(limits.max_bytes).toBe(50 * 1000 * 1000);
    expect(limitIsFixed).toBe(false);
  });

  it("type E4's files, rejected rows and E2's loaded days", () => {
    expect(notReceived.state).toBe("not_received");
    expect(rejected.reason.code).toBe("unknown_cell");
    expect(loadedDay.run.state).toBe("done");
  });
});
// Tests that the generated E1 to E5 types accept the specs' fixture shapes and refuse what the contract does not allow.
