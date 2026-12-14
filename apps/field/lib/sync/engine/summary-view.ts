import { openDb, readMeta, type OutboxItem } from "@/lib/db";

import type { SyncState, SyncSummary } from "../sync-schema";
import { readConnection, type Connection } from "../services/network.device";
import { LAST_SYNCED_KEY, WIFI_ONLY_KEY } from "./run-sync";

type Facts = {
  waiting: number;
  failed: number;
  wifiOnly: boolean;
  connection: Connection;
};

export function stateOf(facts: Facts): SyncState {
  if (facts.failed > 0) return "failed";
  if (facts.connection === "none")
    return facts.waiting > 0 ? "offline" : "synced";
  if (facts.waiting === 0) return "synced";
  if (facts.wifiOnly && facts.connection !== "wifi") return "waitingForWifi";
  return "waiting";
}

function earliest(items: OutboxItem[]): string | null {
  const times = items
    .map((item) => item.next_try_at)
    .filter((time): time is string => time !== null)
    .sort();
  return times[0] ?? null;
}

export async function readSummary(): Promise<SyncSummary> {
  const repos = await openDb();
  const queued = await repos.outbox.where("state", "queued");
  const failed = await repos.outbox.count("state", "failed");
  const facts: Facts = {
    waiting: queued.length,
    failed,
    wifiOnly: (await readMeta(repos, WIFI_ONLY_KEY)) === "true",
    connection: await readConnection(),
  };
  return {
    state: stateOf(facts),
    last_synced_at: await readMeta(repos, LAST_SYNCED_KEY),
    next_try_at: earliest(queued),
    waiting_count: facts.waiting,
    failed_count: failed,
    wifi_only: facts.wifiOnly,
    connection: facts.connection,
    space_left_bytes: null,
  };
}
// The phone's sync summary read from the outbox, the settings and the connection, which K2, K3, K8, K9 and the tab bar share.
