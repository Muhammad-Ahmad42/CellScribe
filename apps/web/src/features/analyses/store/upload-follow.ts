import type { AppError } from "@/lib/errors";

import type { FilesService } from "../services";
import {
  allSentFinal,
  isFinal,
  type NoticeKind,
  type UploadRow,
} from "./upload-rows";

export interface Desk {
  workspaceId: string;
  service: FilesService;
  rows(): readonly UploadRow[];
  file(key: string): File | undefined;
  patch(key: string, change: (row: UploadRow) => UploadRow): UploadRow | null;
  unqueueAll(): void;
  refuse(error: AppError): void;
  notify(kind: NoticeKind, row?: UploadRow | null, seconds?: number): void;
}

export interface RunnerState {
  desk: Desk;
  controllers: Map<string, AbortController>;
  reading: Set<string>;
  again: Set<string>;
  sending: string | null;
  unsubscribe: (() => void) | null;
}

export function finish(
  runner: RunnerState,
  before: UploadRow,
  after: UploadRow | null,
) {
  if (!after || isFinal(before) || !isFinal(after)) return;
  runner.desk.notify("finished", after);
  if (allSentFinal(runner.desk.rows())) runner.desk.notify("allDone");
}

const receivedAs = (fileId: string) => (row: UploadRow) =>
  row.state.kind === "received" && row.state.file.id === fileId;

async function read(runner: RunnerState, fileId: string) {
  const { desk } = runner;
  const before = desk.rows().find(receivedAs(fileId));
  if (!before) return;
  const file = await desk.service.getFile(desk.workspaceId, fileId);
  const state = { kind: "received" as const, file };
  finish(
    runner,
    before,
    desk.patch(before.key, (row) => ({ ...row, state })),
  );
}

export async function follow(runner: RunnerState, fileId: string) {
  const { reading, again } = runner;
  if (reading.has(fileId)) {
    again.add(fileId);
    return;
  }
  reading.add(fileId);
  try {
    await read(runner, fileId);
  } catch {
    again.delete(fileId);
  } finally {
    reading.delete(fileId);
    if (again.delete(fileId)) void follow(runner, fileId);
  }
}

export function followAll(runner: RunnerState) {
  for (const row of runner.desk.rows()) {
    if (row.state.kind === "received" && !isFinal(row)) {
      void follow(runner, row.state.file.id);
    }
  }
}

export function listen(runner: RunnerState) {
  const { service } = runner.desk;
  runner.unsubscribe ??=
    service.subscribe?.((fileId) => void follow(runner, fileId)) ?? null;
}
// Follows each received file: one read at a time per file, read again when asked meanwhile, its final state and the last one noticed.
