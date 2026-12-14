import { openDb, uuid7, type OutboxItem } from "@/lib/db";

import { engineContext } from "./engine/context";

export type OutboxInput =
  | {
      kind: "session";
      session_id: string;
      visit_id: string;
      label: string;
      plan_name: string;
    }
  | {
      kind: "visit_finish";
      visit_id: string;
      finished_at: string;
      label: string;
    };

export type OutboxCounts = { waiting: number; failed: number };

function itemFor(input: OutboxInput, now: string): OutboxItem {
  const session = input.kind === "session";
  return {
    id: uuid7(),
    kind: input.kind,
    ref_id: session ? input.session_id : input.visit_id,
    visit_id: input.visit_id,
    label: input.label,
    plan_name: session ? input.plan_name : "",
    state: "queued",
    stage: session ? "session" : "done",
    attempts: 0,
    next_try_at: null,
    created_at: now,
    done_at: null,
    samples_sent: 0,
    results_sent: 0,
    finished_at: session ? null : input.finished_at,
    failure: null,
  };
}

export async function addToOutbox(input: OutboxInput): Promise<OutboxItem> {
  const repos = await openDb();
  const refId = input.kind === "session" ? input.session_id : input.visit_id;
  const existing = (await repos.outbox.where("ref_id", refId)).find(
    (item) => item.kind === input.kind && item.state !== "done",
  );
  if (existing) return existing;
  const item = itemFor(input, engineContext().now().toISOString());
  await repos.outbox.put(item);
  return item;
}

export async function outboxCounts(): Promise<OutboxCounts> {
  const repos = await openDb();
  return {
    waiting: await repos.outbox.count("state", "queued"),
    failed: await repos.outbox.count("state", "failed"),
  };
}

export async function pendingItems(): Promise<OutboxItem[]> {
  const repos = await openDb();
  return [
    ...(await repos.outbox.where("state", "queued")),
    ...(await repos.outbox.where("state", "failed")),
  ];
}
// The outbox on the phone: adding a session or a visit's finish once, the waiting and failed counts, and what is still to send.
