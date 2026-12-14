import { openDb } from "@/lib/db";
import { ProblemError } from "@/lib/http/problem";

import { requireWorkspace } from "../engine/context";
import { processItem } from "../engine/process";
import { readQueueView } from "../engine/queue-view";
import type { SyncQueue } from "../queue-schema";

export function readQueue(): Promise<SyncQueue> {
  return readQueueView();
}

export function readQueueAfterSync(): Promise<SyncQueue> {
  return readQueueView();
}

export async function retryItem(itemId: string): Promise<string> {
  const repos = await openDb();
  const item = await repos.outbox.get(itemId);
  if (!item) return itemId;
  const fresh = {
    ...item,
    state: "queued" as const,
    attempts: 0,
    next_try_at: null,
  };
  await repos.outbox.put(fresh);
  const stop = await processItem(repos, requireWorkspace(), fresh);
  if (stop) throw new ProblemError(stop);
  const after = await repos.outbox.get(itemId);
  if (after?.state === "failed" && after.failure)
    throw new ProblemError({
      type: "/problems/refused",
      title: after.failure.detail,
      status: after.failure.status,
    });
  if (after?.state === "queued")
    throw new ProblemError({
      type: "/problems/server-error",
      title: "The server didn't answer",
      status: 503,
    });
  return itemId;
}
// K8's queue on the phone's outbox: the queue as it stands, and retrying one failed item now, refused again or sent.
