import {
  markedSpec,
  metaSpec,
  outboxSpec,
  resultsSpec,
  samplesSpec,
  sessionsSpec,
  visitsSpec,
} from "./schema";
import type { Adapter } from "./table";

export function repositoriesOn(adapter: Adapter) {
  return {
    kind: adapter.kind,
    visits: adapter.table(visitsSpec),
    sessions: adapter.table(sessionsSpec),
    samples: adapter.table(samplesSpec),
    results: adapter.table(resultsSpec),
    marked: adapter.table(markedSpec),
    outbox: adapter.table(outboxSpec),
    meta: adapter.table(metaSpec),
  };
}

export type Repositories = ReturnType<typeof repositoriesOn>;

export async function readMeta(
  repos: Repositories,
  key: string,
): Promise<string | null> {
  return (await repos.meta.get(key))?.value ?? null;
}

export async function writeMeta(
  repos: Repositories,
  key: string,
  value: string,
): Promise<void> {
  await repos.meta.put({ id: key, value });
}

export async function removeSession(
  repos: Repositories,
  sessionId: string,
): Promise<void> {
  await repos.samples.removeWhere("session_id", sessionId);
  await repos.results.removeWhere("session_id", sessionId);
  await repos.marked.removeWhere("session_id", sessionId);
  await repos.sessions.remove(sessionId);
}
// One repository per table on the open adapter, the settings in meta, and removing a session with its samples, results and points.
