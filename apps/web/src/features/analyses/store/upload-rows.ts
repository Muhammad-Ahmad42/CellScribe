import { type AppError, errorCause } from "@/lib/errors";

import type { FileCheck } from "../lib/file-checks";
import type { DuplicateExisting, FileStatus } from "../schemas/upload-schema";

export interface Replacement {
  fileName: string;
  loadId: string;
}

export type RowState =
  | { kind: "ready"; queued: boolean }
  | { kind: "refused"; reason: Exclude<FileCheck, "ready"> }
  | { kind: "uploading"; percent: number }
  | { kind: "received"; file: FileStatus }
  | { kind: "duplicate"; existing: DuplicateExisting }
  | { kind: "broken"; cause: "network" | "server" };

export interface UploadRow {
  key: string;
  idempotencyKey: string;
  name: string;
  sizeBytes: number;
  sent: boolean;
  replaces: Replacement | null;
  state: RowState;
}

export type NoticeKind =
  | "started"
  | "uploaded"
  | "finished"
  | "stopped"
  | "closed"
  | "allDone"
  | "rateLimited";

export interface Notice {
  id: number;
  kind: NoticeKind;
  row: UploadRow | null;
  seconds: number | null;
}

const FINAL_FILE_STATES: readonly FileStatus["state"][] = [
  "loaded",
  "failed",
  "infected",
];

export function isFinal(row: UploadRow): boolean {
  const { state } = row;
  if (state.kind === "received")
    return FINAL_FILE_STATES.includes(state.file.state);
  return (
    state.kind === "duplicate" ||
    state.kind === "broken" ||
    state.kind === "refused"
  );
}

export const isFinished = (row: UploadRow) => row.sent && isFinal(row);

export const isWaiting = (row: UploadRow) =>
  row.state.kind === "ready" && !row.state.queued;

export const isQueued = (row: UploadRow) =>
  row.state.kind === "ready" && row.state.queued;

export function failedState(error: AppError): RowState | null {
  if (error.status === 413) return { kind: "refused", reason: "too_large" };
  if (error.status === 415) return { kind: "refused", reason: "wrong_type" };
  if (["rate_limited", "permission", "session"].includes(error.kind))
    return null;
  const cause = errorCause(error);
  const dropped = cause === "network" || cause === "timeout";
  return { kind: "broken", cause: dropped ? "network" : "server" };
}

export function allSentFinal(rows: readonly UploadRow[]): boolean {
  const sent = rows.filter((row) => row.sent);
  return sent.length > 0 && sent.every(isFinal);
}

export function unqueued(row: UploadRow): UploadRow {
  return isQueued(row) || row.state.kind === "uploading"
    ? { ...row, state: { kind: "ready", queued: false } }
    : row;
}
// The uploads store's rows (E3 §8, O11 §6): each row's state from chosen to final, the notices O11 announces, and their rules.
