import { appError, NETWORK_TITLE } from "@/lib/errors";
import { scenarioFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import { failNotFound, readNorth } from "../mocks/analyses-mock-reads";
import { analysesVariant, SOURCE } from "../mocks/analyses-mock-variant";
import { filesFixtures } from "../mocks/files.fixtures";
import {
  addReceivedFile,
  receivedFile,
  subscribeReceivedFiles,
} from "../mocks/received-files";
import type {
  FilesService,
  UploadAnswer,
  UploadOptions,
} from "./files-service";

export const PROGRESS_TICK_MS = 250;
const SLOW_TICK_MS = 1000;
const STEPS = [20, 40, 64, 80, 100];
const DROPS_AFTER = 2;
const answers = createMockIdempotency<UploadAnswer>();
const dropped = new Set<string>();

const broken = () =>
  appError("unavailable", {
    title: NETWORK_TITLE,
    cause: "network",
    safeToRetry: true,
  });

function wait(milliseconds: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(broken());
    const timer = setTimeout(resolve, milliseconds);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(broken());
    });
  });
}

function dropsNow(key: string, step: number) {
  if (analysesVariant() !== "uploadDropped" || step !== DROPS_AFTER)
    return false;
  if (dropped.has(key)) return false;
  dropped.add(key);
  return true;
}

async function playProgress(options: UploadOptions) {
  const tick = scenarioFor(SOURCE) === "slow" ? SLOW_TICK_MS : PROGRESS_TICK_MS;
  for (const [step, percent] of STEPS.entries()) {
    await wait(tick, options.signal);
    if (dropsNow(options.idempotencyKey, step)) throw broken();
    options.onProgress?.(percent);
  }
}

function answerFor(file: File, replaces: string | null): UploadAnswer {
  if (file.name.includes("16Nov")) {
    return { outcome: "duplicate", existing: filesFixtures.duplicate };
  }
  const status = addReceivedFile(file, replaces, Date.now());
  return { outcome: "accepted", file: status };
}

async function send(file: File, options: UploadOptions) {
  await playProgress(options);
  const replaces = options.replacesLoadId ?? null;
  const body = { name: file.name, size: file.size, replaces };
  return answers.run(options.idempotencyKey, body, () =>
    answerFor(file, replaces),
  );
}

export const filesService: FilesService = {
  uploadFile: async (workspaceId, file, options) =>
    await readNorth(workspaceId, () => send(file, options)),
  getFile: (workspaceId, fileId) =>
    readNorth(workspaceId, () => receivedFile(fileId) ?? failNotFound()),
  subscribe: subscribeReceivedFiles,
};

export function resetMockUploads() {
  answers.reset();
  dropped.clear();
}
// The mock files service: plays each file's progress, answers by its name (16Nov is a duplicate), keeps its key, and walks it.
