import { ProblemError } from "@/lib/http/problem";
import type { OutboxItem, Repositories, SessionRow } from "@/lib/db";

import * as api from "../services/field-sync.http";
import { engineContext } from "./context";
import { markedPointPayload, resultPayloads, samplePayload } from "./payloads";
import { plannedPoints, planIdOf } from "./session-facts";

export const BATCH_SIZE = 200;

type Payload = { id: string };
type Kind = "samples" | "results";

const objectOf = (data: unknown): Record<string, unknown> =>
  typeof data === "object" && data !== null
    ? (data as Record<string, unknown>)
    : {};

const now = () => engineContext().now().toISOString();

const MISMATCH = new ProblemError({
  type: "/problems/count-mismatch",
  title: "The server's count didn't match",
  status: 409,
});

export class BatchError extends ProblemError {
  readonly range: { from: number; to: number };

  constructor(error: unknown, range: { from: number; to: number }) {
    super(
      error instanceof ProblemError
        ? error.problem
        : { type: "/problems/unknown", title: "Upload failed", status: 0 },
    );
    this.range = range;
  }
}

async function sendOne(
  workspaceId: string,
  item: OutboxItem,
  kind: Kind,
  chunk: Payload[],
  range: { from: number; to: number },
): Promise<void> {
  const batch = { batch_id: chunk[0]?.id ?? item.id, items: chunk };
  const ack = await api
    .sendBatch(workspaceId, item.ref_id, kind, batch)
    .catch((error: unknown) => {
      throw new BatchError(error, range);
    });
  if (ack.accepted + ack.duplicates !== chunk.length)
    throw new BatchError(MISMATCH, range);
}

async function sendAll(
  repos: Repositories,
  workspaceId: string,
  start: OutboxItem,
  kind: Kind,
  payloads: Payload[],
): Promise<OutboxItem> {
  const field = kind === "samples" ? "samples_sent" : "results_sent";
  let item = start;
  while (item[field] < payloads.length) {
    const from = item[field];
    const chunk = payloads.slice(from, from + BATCH_SIZE);
    await sendOne(workspaceId, item, kind, chunk, {
      from: from + 1,
      to: from + chunk.length,
    });
    item = { ...item, [field]: from + chunk.length };
    await repos.outbox.put(item);
  }
  return { ...item, stage: kind === "samples" ? "results" : "done" };
}

async function createSession(
  repos: Repositories,
  workspaceId: string,
  session: SessionRow,
  results: ReturnType<typeof resultPayloads>,
  samples: number,
): Promise<void> {
  const marked = await repos.marked.where("session_id", session.id);
  const visit = await repos.visits.get(session.visit_id);
  await api.createSession(workspaceId, {
    id: session.id,
    visit_id: session.visit_id,
    plan_id: planIdOf(visit?.data),
    started_at: session.started_at,
    ended_at: session.stopped_at ?? session.started_at,
    device: engineContext().device(),
    server: null,
    battery: { start_pct: null, end_pct: null },
    nr_reporting: "full",
    points: [
      ...plannedPoints(visit?.data, results),
      ...marked.map(markedPointPayload),
    ],
    expected: { samples, results: results.length },
  });
}

async function markSynced(repos: Repositories, session: SessionRow) {
  const synced_at = now();
  const data = { ...objectOf(session.data), state: "synced", synced_at };
  await repos.sessions.put({ ...session, state: "synced", synced_at, data });
}

export async function uploadSession(
  repos: Repositories,
  workspaceId: string,
  start: OutboxItem,
): Promise<OutboxItem> {
  const session = await repos.sessions.get(start.ref_id);
  if (!session)
    return { ...start, state: "done", stage: "done", done_at: now() };
  const samples = (await repos.samples.where("session_id", session.id)).map(
    samplePayload,
  );
  const results = resultPayloads(
    await repos.results.where("session_id", session.id),
  );
  let item = start;
  if (item.stage === "session") {
    await createSession(repos, workspaceId, session, results, samples.length);
    item = { ...item, stage: "samples" };
    await repos.outbox.put(item);
  }
  if (item.stage === "samples")
    item = await sendAll(repos, workspaceId, item, "samples", samples);
  if (item.stage === "results")
    item = await sendAll(repos, workspaceId, item, "results", results);
  await markSynced(repos, session);
  return { ...item, state: "done", stage: "done", done_at: now() };
}

export async function uploadFinish(
  workspaceId: string,
  item: OutboxItem,
): Promise<OutboxItem> {
  await api.finishVisit(
    workspaceId,
    item.ref_id,
    item.finished_at ?? item.created_at,
    item.id,
  );
  return { ...item, state: "done", done_at: now() };
}
// Uploads one outbox item: a session, then its samples and results in batches of 200 acknowledged by count, or a visit's finish.
