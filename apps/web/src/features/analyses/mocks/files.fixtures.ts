import { uploadLimitsMedia_typesValues } from "@cellscribe/contracts";

import { appError } from "@/lib/errors";

import type {
  DuplicateExisting,
  FileAccepted,
  FileStatus,
  FileStep,
  UploadLimits,
} from "../schemas/upload-schema";
import { LOAD_ID } from "./loads.fixtures";

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";
const SHA = "3f7a9c2e5b8d1f4a6c0e9b2d7f5a3c8e1b6d4f9a2c7e5b0d8f3a6c1e9b4d7f2a";
export const REJECTED_LOAD_ID = "019a8c64-3f40-7b52-8c63-d7e8f9a0b124";
export const EARLIER_LOAD_ID = "019a8779-3b4c-7d5e-9f60-7b8c9d0e1f2a";

const limits: UploadLimits = {
  media_types: [...uploadLimitsMedia_typesValues],
  max_bytes: 52428800,
  max_files: 10,
};

const received: FileStatus = {
  id: "019a8c38-4e65-7f76-8087-c1d2e3f4a5b6",
  name: "KPI_NR_17Nov.xlsx",
  size_bytes: 4404019,
  sha256: SHA,
  received_at: "2026-11-18T03:12:00Z",
  state: "received",
  step: "waiting_for_scan",
  load_id: null,
  health_score: null,
  days: null,
  reason: null,
  replaces_load_id: null,
};

const accepted: FileAccepted = { file: received, job: { id: "1851" } };

const loaded: FileStatus = {
  ...received,
  state: "loaded",
  step: null,
  load_id: LOAD_ID,
  health_score: 92,
  days: { first: "2026-11-17", last: "2026-11-17" },
};

const rowsRejected: FileStatus = {
  ...loaded,
  state: "failed",
  load_id: REJECTED_LOAD_ID,
  health_score: null,
  reason: {
    code: "rows_rejected",
    text: "The file couldn't be read: 214 rows were rejected.",
    rows_rejected: 214,
    trace_id: null,
  },
};

const formatNotRecognised: FileStatus = {
  ...received,
  state: "failed",
  step: null,
  reason: {
    code: "format_not_recognised",
    text: "CellScribe doesn't recognise this file's columns.",
    rows_rejected: null,
    trace_id: null,
  },
};

const attemptsExhausted: FileStatus = {
  ...formatNotRecognised,
  reason: {
    code: "attempts_exhausted",
    text: "Couldn't finish checking this file.",
    rows_rejected: null,
    trace_id: TRACE,
  },
};

const infected: FileStatus = {
  ...formatNotRecognised,
  state: "infected",
  reason: {
    code: "malware_found",
    text: "This file didn't pass the security scan and was deleted.",
    rows_rejected: null,
    trace_id: TRACE,
  },
};

const duplicate: DuplicateExisting = {
  file_id: "019a8778-2a3b-7c4d-8e5f-6a7b8c9d0e1f",
  name: "KPI_NR_16Nov.xlsx",
  loaded_at: "2026-11-16T03:12:00Z",
  load_id: EARLIER_LOAD_ID,
};

const progressScript: readonly FileStep[] = [
  "waiting_for_scan",
  "checking_file",
  "mapping_columns",
  "loading_rows",
  "scoring_health",
];

function refusal(status: number, type: string, title: string) {
  return appError("validation", { status, type, title, traceId: TRACE });
}

export const filesFixtures = {
  limits,
  accepted,
  loaded,
  rowsRejected,
  formatNotRecognised,
  attemptsExhausted,
  infected,
  duplicate,
  progressScript,
  tooLarge: refusal(413, "/problems/file-too-large", "Too large"),
  wrongType: refusal(415, "/problems/unsupported-file-type", "Wrong type"),
};
// The upload fixtures (E3 §6, O11 §6): the limits, KPI_NR_17Nov.xlsx received and loaded, each failure and the duplicate.
