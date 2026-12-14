import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";

import { syncQueueFixtures } from "../mocks/sync-queue.fixtures";
import { syncQueueSchema, type SyncQueue } from "../queue-schema";

function queueForScenario(): SyncQueue {
  const scenario = currentScenario();
  if (scenario === "empty") return syncQueueFixtures.allSynced;
  if (scenario === "error" || scenario === "rateLimited")
    return syncQueueFixtures.failed;
  if (scenario === "partial") return syncQueueFixtures.incomplete;
  if (scenario === "slow") return syncQueueFixtures.uploading;
  if (scenario === "stale") return syncQueueFixtures.neglected;
  return syncQueueFixtures.waiting;
}

export function readQueue(): Promise<SyncQueue> {
  return runMock(() => syncQueueSchema.parse(queueForScenario()), {});
}

export function readQueueAfterSync(): Promise<SyncQueue> {
  return runMock(() => {
    const queue = queueForScenario();
    return syncQueueSchema.parse({
      ...queue,
      waiting: [],
      others: [],
      last_contact_at: queue.read_at,
    });
  }, {});
}

export function retryItem(itemId: string): Promise<string> {
  return runMock(() => itemId, {
    rateLimited: problemFixtures.rateLimited,
    offline: problemFixtures.offline,
    revoked: problemFixtures.deviceRevoked,
  });
}
// K8's outbox read and the retry of one failed item on mock data; the real outbox and engine are lib/sync's in 7.3.
