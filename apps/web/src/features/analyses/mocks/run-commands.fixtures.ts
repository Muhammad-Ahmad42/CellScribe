import { appError } from "@/lib/errors";

import type { RunRequest, RunsStarted } from "../schemas/run-command-schema";

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

export const NORTH_CLUSTER_ID = "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60";

const startRequest: RunRequest = {
  first_day: "2026-11-18",
  last_day: "2026-11-18",
  cells: { kind: "group", group_id: NORTH_CLUSTER_ID },
  excluded_cell_ids: [],
  kpi_slots: [4, 5, 6],
};

const started: RunsStarted = {
  runs: [
    {
      id: "019a8d10-3c4b-7a5e-9f60-1b2c3d4e5f60",
      day: "2026-11-18",
      job: { id: "1843" },
    },
  ],
  job: { id: "1843" },
};

const startedTwoDays: RunsStarted = {
  runs: [
    {
      id: "019a8d10-3c4b-7a5e-9f60-1b2c3d4e5f60",
      day: "2026-11-17",
      job: { id: "1843" },
    },
    {
      id: "019a8d10-4d5c-7b6f-8a71-2c3d4e5f6071",
      day: "2026-11-18",
      job: { id: "1844" },
    },
  ],
  job: { id: "1843" },
};

function refused(path: string, detail: string, code: string) {
  return appError("validation", {
    status: 422,
    title: "The request is not valid",
    traceId: TRACE,
    fields: { [path]: [detail] },
    codes: { [path]: [code] },
  });
}

export const runRefusals = {
  unknownCells: (names: readonly string[]) =>
    refused(
      "cells.names",
      `These cells aren't in this workspace: ${names.join(", ")}`,
      "unknown_cells",
    ),
  noDataForDay: (day: string) =>
    refused(
      "first_day",
      `No files are loaded for ${day}. Choose another day or upload files.`,
      "no_load_for_day",
    ),
  rangeTooLong: () =>
    refused("last_day", "Choose 31 days or fewer.", "range_too_long"),
};

export const runStateConflicts = {
  notCancellable: appError("conflict", {
    status: 409,
    type: "/problems/run-not-cancellable",
    title: "The analysis can't be cancelled",
    detail: "This analysis already finished.",
    traceId: TRACE,
  }),
  notRetryable: appError("conflict", {
    status: 409,
    type: "/problems/run-not-retryable",
    title: "Nothing to retry",
    detail: "No step of this analysis has failed.",
    traceId: TRACE,
  }),
};

export const runCommandFixtures = { startRequest, started, startedTwoDays };
// The run command fixtures of the contract's examples (E2, E4, E5 §6): North cluster's start and its answer, the 422 refusals, the 409s.
