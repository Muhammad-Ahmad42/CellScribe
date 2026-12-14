import { openDb, writeMeta } from "@/lib/db";
import { ProblemError } from "@/lib/http/problem";

import { runSyncOnce, WIFI_ONLY_KEY } from "../engine/run-sync";
import { readSummary } from "../engine/summary-view";
import {
  addToOutbox,
  outboxCounts,
  type OutboxCounts,
  type OutboxInput,
} from "../outbox";
import type { SyncSummary } from "../sync-schema";

export function readSyncSummary(): Promise<SyncSummary> {
  return readSummary();
}

export async function runSync(): Promise<SyncSummary> {
  const report = await runSyncOnce({ download: true, uploads: true });
  if (report.problem) throw new ProblemError(report.problem);
  return readSummary();
}

export async function saveWifiOnly(wifiOnly: boolean): Promise<void> {
  await writeMeta(await openDb(), WIFI_ONLY_KEY, String(wifiOnly));
}

export async function enqueue(
  input: OutboxInput,
): Promise<OutboxCounts | null> {
  await addToOutbox(input);
  return outboxCounts();
}
// The shared sync summary on the phone's own store: read it, run the engine once, keep Wi-Fi only, and add to the outbox.
