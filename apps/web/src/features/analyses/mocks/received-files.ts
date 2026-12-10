import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import type { FileStatus, FileStep } from "../schemas/upload-schema";
import { analysesVariant } from "./analyses-mock-variant";
import { filesFixtures } from "./files.fixtures";

export const FILE_STEP_MS = 900;

type Ending = Pick<
  FileStatus,
  "state" | "load_id" | "health_score" | "days" | "reason"
>;
type Held = { status: FileStatus; script: FileStep[]; end: Ending };

const held = new Map<string, Held>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<(fileId: string) => void>();
let version = 0;

const STATE_OF: Readonly<Record<FileStep, FileStatus["state"]>> = {
  waiting_for_scan: "received",
  checking_file: "checking",
  mapping_columns: "checking",
  loading_rows: "loading",
  scoring_health: "loading",
};

function ending(name: string): { end: Ending; steps: number } {
  const pick = ({ state, load_id, health_score, days, reason }: FileStatus) =>
    ({ state, load_id, health_score, days, reason }) satisfies Ending;
  const variant = analysesVariant();
  if (variant === "fileInfected")
    return { end: pick(filesFixtures.infected), steps: 1 };
  if (name.includes("unknown-format"))
    return { end: pick(filesFixtures.formatNotRecognised), steps: 3 };
  if (name.includes("bad-rows"))
    return { end: pick(filesFixtures.rowsRejected), steps: 4 };
  if (variant === "fileWillFail")
    return { end: pick(filesFixtures.attemptsExhausted), steps: 4 };
  return { end: pick(filesFixtures.loaded), steps: 5 };
}

function publish(status: FileStatus) {
  version += 1;
  emitMockLiveEvent({
    type: "job.progress",
    resource_type: "file",
    resource_id: status.id,
    version: String(version),
  });
  for (const listener of [...listeners]) listener(status.id);
}

function schedule(entry: Held) {
  if (analysesVariant() === "scannerDown") return;
  const { id } = entry.status;
  timers.set(
    id,
    setTimeout(() => tick(entry), FILE_STEP_MS),
  );
}

function tick(entry: Held) {
  const next = entry.script.shift();
  entry.status = next
    ? { ...entry.status, step: next, state: STATE_OF[next] }
    : { ...entry.status, ...entry.end, step: null };
  publish(entry.status);
  if (next) schedule(entry);
}

export function addReceivedFile(
  file: Pick<File, "name" | "size">,
  replacesLoadId: string | null,
  now: number,
): FileStatus {
  const { end, steps } = ending(file.name);
  const status: FileStatus = {
    ...filesFixtures.accepted.file,
    id: crypto.randomUUID(),
    name: file.name,
    size_bytes: Math.max(file.size, 1),
    received_at: new Date(now).toISOString(),
    replaces_load_id: replacesLoadId,
  };
  const script = filesFixtures.progressScript.slice(1, steps);
  const entry = { status, script, end };
  held.set(status.id, entry);
  schedule(entry);
  return structuredClone(status);
}

export function receivedFile(fileId: string): FileStatus | null {
  const entry = held.get(fileId);
  return entry ? structuredClone(entry.status) : null;
}

export function subscribeReceivedFiles(listener: (fileId: string) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetReceivedFiles() {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  held.clear();
}
// Mock only: the files received in this tab, each walking its server steps every 0.9 s, raising job.progress, then ending by its name.
