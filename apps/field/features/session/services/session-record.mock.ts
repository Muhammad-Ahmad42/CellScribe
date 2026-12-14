import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { ProblemError } from "@/lib/http/problem";

import type { FieldSession, SessionState } from "../schemas/session";
import { db } from "./context-service.mock";
import { nextId } from "./local-db.mock";

const WRITE_FAILURES = { revoked: problemFixtures.deviceRevoked };

function find(sessionId: string): FieldSession {
  const session = db().sessions.get(sessionId);
  if (!session) throw new ProblemError(problemFixtures.notFound);
  return session;
}

function put(session: FieldSession): FieldSession {
  db().sessions.set(session.id, session);
  return session;
}

export function startSession(
  visitId: string,
  now: string,
): Promise<FieldSession> {
  return runMock(() => {
    const session: FieldSession = {
      id: nextId("session"),
      visit_id: visitId,
      state: "recording",
      started_at: now,
      stopped_at: null,
      synced_at: null,
      samples: 0,
      marked: 0,
    };
    db().results.set(session.id, []);
    db().marked.set(session.id, []);
    return put(session);
  }, WRITE_FAILURES);
}

export function setSessionState(
  sessionId: string,
  state: SessionState,
  now: string,
): Promise<FieldSession> {
  return runMock(() => {
    const session = find(sessionId);
    const stopped_at = state === "stopped" ? now : session.stopped_at;
    return put({ ...session, state, stopped_at });
  }, WRITE_FAILURES);
}

export function markPoint(
  sessionId: string,
  mark: { now: string; cell: string; rsrp: number | null },
): Promise<FieldSession> {
  return runMock(() => {
    const session = find(sessionId);
    const number = session.marked + 1;
    const rows = db().marked.get(sessionId) ?? [];
    db().marked.set(sessionId, [
      ...rows,
      { number, taken_at: mark.now, cell: mark.cell, rsrp: mark.rsrp },
    ]);
    return put({ ...session, marked: number });
  }, WRITE_FAILURES);
}

export function addSample(sessionId: string, reading: unknown): void {
  if (reading === undefined) return;
  const session = db().sessions.get(sessionId);
  if (session?.state === "recording")
    put({ ...session, samples: session.samples + 1 });
}
// The phone's session rows on mock data: start, pause, resume and stop a session, mark a point, and count each sample.
