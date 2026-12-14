import { openDb, uuid7, type SessionRow } from "@/lib/db";
import { ProblemError } from "@/lib/http/problem";

import {
  fieldSessionSchema,
  type FieldSession,
  type SessionState,
} from "../schemas/session";

const NOT_FOUND = {
  type: "/problems/not-found",
  title: "This session isn't on the phone",
  status: 404,
};

export const sessionRow = (session: FieldSession): SessionRow => ({
  id: session.id,
  visit_id: session.visit_id,
  state: session.state,
  started_at: session.started_at,
  stopped_at: session.stopped_at,
  synced_at: session.synced_at,
  data: session,
});

export async function findSession(sessionId: string): Promise<FieldSession> {
  const row = await (await openDb()).sessions.get(sessionId);
  const parsed = fieldSessionSchema.safeParse(row?.data);
  if (!parsed.success) throw new ProblemError(NOT_FOUND);
  return parsed.data;
}

export async function putSession(session: FieldSession): Promise<FieldSession> {
  await (await openDb()).sessions.put(sessionRow(session));
  return session;
}

export function startSession(
  visitId: string,
  now: string,
): Promise<FieldSession> {
  return putSession({
    id: uuid7(),
    visit_id: visitId,
    state: "recording",
    started_at: now,
    stopped_at: null,
    synced_at: null,
    samples: 0,
    marked: 0,
  });
}

export async function setSessionState(
  sessionId: string,
  state: SessionState,
  now: string,
): Promise<FieldSession> {
  const session = await findSession(sessionId);
  const stopped_at = state === "stopped" ? now : session.stopped_at;
  return putSession({ ...session, state, stopped_at });
}

export async function markPoint(
  sessionId: string,
  mark: { now: string; cell: string; rsrp: number | null },
): Promise<FieldSession> {
  const session = await findSession(sessionId);
  const number = session.marked + 1;
  const point = {
    number,
    taken_at: mark.now,
    cell: mark.cell,
    rsrp: mark.rsrp,
  };
  await (
    await openDb()
  ).marked.put({
    id: uuid7(),
    session_id: sessionId,
    number,
    data: point,
  });
  return putSession({ ...session, marked: number });
}

let writes: Promise<void> = Promise.resolve();

async function writeSample(sessionId: string, reading: unknown) {
  const repos = await openDb();
  const session = await findSession(sessionId);
  if (session.state !== "recording") return;
  const taken_at = new Date().toISOString();
  await repos.samples.put({
    id: uuid7(),
    session_id: sessionId,
    taken_at,
    data: reading,
  });
  await putSession({ ...session, samples: session.samples + 1 });
}

export function addSample(sessionId: string, reading: unknown): void {
  writes = writes
    .then(() => writeSample(sessionId, reading))
    .catch(() => undefined);
}

export const settledSamples = () => writes;
// The phone's session rows in the encrypted store: start, pause, resume, stop, a marked point, and each radio reading as a sample.
