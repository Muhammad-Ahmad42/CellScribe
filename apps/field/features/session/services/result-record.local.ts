import { openDb } from "@/lib/db";
import { uploadNow } from "@/lib/sync/engine-api";

import {
  testResultSchema,
  type SessionResult,
  type TestResult,
} from "../schemas/results";
import { buildSessionResult } from "./local-db.result";
import { findSession, putSession } from "./session-record.local";

export async function readResults(sessionId: string): Promise<TestResult[]> {
  const rows = await (await openDb()).results.where("session_id", sessionId);
  return rows.flatMap((row) => {
    const parsed = testResultSchema.safeParse(row.data);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function saveResult(
  sessionId: string,
  result: TestResult,
): Promise<TestResult> {
  const repos = await openDb();
  for (const row of await repos.results.where("session_id", sessionId)) {
    const earlier = testResultSchema.safeParse(row.data);
    if (
      earlier.success &&
      earlier.data.point_id === result.point_id &&
      earlier.data.kind === result.kind &&
      !earlier.data.replaced
    )
      await repos.results.put({
        ...row,
        data: { ...earlier.data, replaced: true },
      });
  }
  await repos.results.put({
    id: result.id,
    session_id: sessionId,
    point_id: result.point_id,
    data: result,
  });
  return result;
}

export type RunSeed = {
  results: TestResult[];
  live: null;
  lostAt: string | null;
};

export async function readRun(sessionId: string | null): Promise<RunSeed> {
  return {
    results: sessionId ? await readResults(sessionId) : [],
    live: null,
    lostAt: null,
  };
}

export async function readSessionResult(
  sessionId: string,
): Promise<SessionResult | null> {
  const session = await findSession(sessionId).catch(() => null);
  return session
    ? buildSessionResult(session, await readResults(sessionId))
    : null;
}

export async function saveSession(
  sessionId: string,
  now: string,
): Promise<SessionResult> {
  const session = await findSession(sessionId);
  const saved = await putSession({
    ...session,
    state: session.state === "synced" ? "synced" : "saved",
    stopped_at: session.stopped_at ?? now,
  });
  return buildSessionResult(saved, await readResults(sessionId));
}

export async function followSync(
  sessionId: string,
  now: string,
): Promise<SessionResult | null> {
  await uploadNow().catch(() => now);
  return readSessionResult(sessionId);
}
// The phone's results in the encrypted store: each test's result as it ends, one session's results, saving it and its upload.
