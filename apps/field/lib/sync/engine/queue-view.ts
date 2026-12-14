import { openDb, readMeta, type OutboxItem, type Repositories } from "@/lib/db";

import type {
  FailedItem,
  OtherItem,
  SyncQueue,
  WaitingSession,
} from "../queue-schema";
import { engineContext } from "./context";
import { LAST_SYNCED_KEY } from "./run-sync";

const SAMPLE_BYTES = 400;
const RESULT_BYTES = 300;
const FINISH_BYTES = 200;

async function waitingOf(
  repos: Repositories,
  item: OutboxItem,
): Promise<WaitingSession> {
  const session = await repos.sessions.get(item.ref_id);
  const samples = await repos.samples.count("session_id", item.ref_id);
  const results = await repos.results.count("session_id", item.ref_id);
  const samplesWaiting = Math.max(0, samples - item.samples_sent);
  const resultsWaiting = Math.max(0, results - item.results_sent);
  const started = item.samples_sent > 0 || item.results_sent > 0;
  return {
    session_id: item.ref_id,
    visit_id: item.visit_id,
    visit_label: item.label,
    plan_name: item.plan_name,
    started_at: session?.started_at ?? item.created_at,
    ended_at: session?.stopped_at ?? item.created_at,
    samples_waiting: samplesWaiting,
    results_waiting: resultsWaiting,
    bytes_waiting:
      samplesWaiting * SAMPLE_BYTES + resultsWaiting * RESULT_BYTES,
    state: started ? "incomplete" : "queued",
    progress: started
      ? {
          samples_sent: item.samples_sent,
          samples_total: samples,
          results_sent: item.results_sent,
          results_total: results,
        }
      : null,
    server_count: null,
  };
}

const otherOf = (item: OutboxItem): OtherItem => ({
  item_id: item.id,
  kind: "visit_finish",
  visit_label: item.label,
  bytes: FINISH_BYTES,
});

function failedOf(item: OutboxItem): FailedItem {
  const failure = item.failure;
  const stage = failure?.stage ?? "session";
  return {
    item_id: item.id,
    session_id: item.ref_id,
    visit_label: item.label,
    kind:
      item.kind === "visit_finish"
        ? "visit_finish"
        : stage === "done"
          ? "results"
          : stage,
    range:
      failure?.from != null && failure.to != null
        ? { from: failure.from, to: failure.to }
        : null,
    status: failure?.status ?? 0,
    detail: failure?.detail ?? "",
    trace_id: failure?.trace_id ?? "",
    failed_at: failure?.failed_at ?? item.created_at,
  };
}

export async function readQueueView(): Promise<SyncQueue> {
  const repos = await openDb();
  const queued = await repos.outbox.where("state", "queued");
  const failed = await repos.outbox.where("state", "failed");
  const sessions = queued.filter((item) => item.kind === "session");
  return {
    read_at: engineContext().now().toISOString(),
    waiting: await Promise.all(sessions.map((item) => waitingOf(repos, item))),
    others: queued.filter((item) => item.kind === "visit_finish").map(otherOf),
    failed: failed.map(failedOf),
    last_contact_at: await readMeta(repos, LAST_SYNCED_KEY),
  };
}
// K8's queue read from the outbox: waiting sessions with what is left to send, visit finishes, and failed items with their reasons.
