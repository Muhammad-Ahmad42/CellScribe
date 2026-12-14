import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";

import { syncFixtures } from "../mocks/sync.fixtures";
import { addToOutbox, type OutboxCounts, type OutboxInput } from "../outbox";
import type { SyncSummary } from "../sync-schema";

function summaryForScenario(): SyncSummary {
  const scenario = currentScenario();
  if (scenario === "offline") return syncFixtures.offline;
  if (scenario === "accessChanged") return syncFixtures.stopped;
  if (scenario === "empty") return syncFixtures.allSynced;
  if (scenario === "error" || scenario === "rateLimited")
    return syncFixtures.failed;
  if (scenario === "slow") return syncFixtures.uploading;
  if (scenario === "stale") return syncFixtures.lowStorage;
  return syncFixtures.waiting;
}

export function readSyncSummary(): Promise<SyncSummary> {
  return runMock(summaryForScenario, {});
}

export function runSync(): Promise<SyncSummary> {
  return runMock(
    () => ({
      ...syncFixtures.allSynced,
      last_synced_at: "2026-11-18T05:40:00Z",
    }),
    {
      offline: problemFixtures.offline,
      error: problemFixtures.serverError,
      accessChanged: problemFixtures.forbidden,
      revoked: problemFixtures.deviceRevoked,
    },
  );
}
export async function saveWifiOnly(wifiOnly: boolean): Promise<void> {
  await runMock(() => wifiOnly, {});
}

export async function enqueue(
  input: OutboxInput,
): Promise<OutboxCounts | null> {
  await addToOutbox(input);
  return null;
}
// The sync summary, one sync run, Wi-Fi only and the outbox on mock data; the outbox sits in the memory store.
