import { type AppError, asAppError } from "@/lib/errors";

import type { UploadAnswer } from "../services/files-service";
import {
  type Desk,
  finish,
  follow,
  followAll,
  listen,
  type RunnerState,
} from "./upload-follow";
import {
  failedState,
  isQueued,
  type RowState,
  unqueued,
  type UploadRow,
} from "./upload-rows";

export type { Desk } from "./upload-follow";

export interface UploadRunner {
  pump(): void;
  abort(key: string): void;
  follow(fileId: string): Promise<void>;
  followAll(): void;
  stop(): void;
}

const rowOf = (runner: RunnerState, key: string) =>
  runner.desk.rows().find((row) => row.key === key);

function settle(runner: RunnerState, key: string, answer: UploadAnswer) {
  const row = rowOf(runner, key);
  if (!row) return;
  const state: RowState =
    answer.outcome === "accepted"
      ? { kind: "received", file: answer.file }
      : { kind: "duplicate", existing: answer.existing };
  const after = runner.desk.patch(key, (current) => ({ ...current, state }));
  if (answer.outcome === "accepted") runner.desk.notify("uploaded", after);
  finish(runner, row, after);
}

function fail(runner: RunnerState, key: string, error: AppError) {
  const { desk } = runner;
  const row = rowOf(runner, key);
  if (!row) return;
  const state = failedState(error);
  if (state) {
    finish(
      runner,
      row,
      desk.patch(key, (current) => ({ ...current, state })),
    );
    return;
  }
  desk.patch(key, unqueued);
  desk.unqueueAll();
  if (error.kind === "rate_limited") {
    desk.notify("rateLimited", row, error.retryAfter ?? 0);
  }
  if (error.kind === "permission") desk.refuse(error);
}

const progressTo = (percent: number) => (row: UploadRow) =>
  row.state.kind === "uploading"
    ? { ...row, state: { kind: "uploading" as const, percent } }
    : row;

async function send(runner: RunnerState, row: UploadRow, file: File) {
  const { desk } = runner;
  const controller = new AbortController();
  runner.controllers.set(row.key, controller);
  listen(runner);
  try {
    const answer = await desk.service.uploadFile(desk.workspaceId, file, {
      idempotencyKey: row.idempotencyKey,
      replacesLoadId: row.replaces?.loadId ?? null,
      signal: controller.signal,
      onProgress: (percent) => desk.patch(row.key, progressTo(percent)),
    });
    if (!controller.signal.aborted) settle(runner, row.key, answer);
  } catch (error) {
    if (!controller.signal.aborted) fail(runner, row.key, asAppError(error));
  } finally {
    runner.controllers.delete(row.key);
    runner.sending = null;
    pump(runner);
  }
}

function pump(runner: RunnerState) {
  if (runner.sending) return;
  const next = runner.desk.rows().find(isQueued);
  const file = next ? runner.desk.file(next.key) : undefined;
  if (!next || !file) return;
  runner.sending = next.key;
  const state: RowState = { kind: "uploading", percent: 0 };
  const row = runner.desk.patch(next.key, (current) => ({ ...current, state }));
  if (row) void send(runner, row, file);
}

export function createUploadRunner(desk: Desk): UploadRunner {
  const runner: RunnerState = {
    desk,
    controllers: new Map(),
    reading: new Set(),
    again: new Set(),
    sending: null,
    unsubscribe: null,
  };
  return {
    pump: () => pump(runner),
    abort: (key) => runner.controllers.get(key)?.abort(),
    follow: (fileId) => follow(runner, fileId),
    followAll: () => followAll(runner),
    stop() {
      runner.controllers.forEach((controller) => controller.abort());
      runner.unsubscribe?.();
      runner.unsubscribe = null;
    },
  };
}
// Sends the queued files one at a time with their own keys, and settles each answer or failure; upload-follow follows the rest.
