import type { SessionVariant } from "../lib/variants";
import {
  runningSession,
  sessionIds,
  visitIds,
} from "../mocks/context.fixtures";
import { markedFixture, testsFixtures } from "../mocks/tests.fixtures";
import type { TestResult } from "../schemas/results";
import type { FieldSession } from "../schemas/session";
import type { LocalDb } from "./local-db.mock";

const NO_SESSION = new Set<SessionVariant>([
  "notRecording",
  "firstAsk",
  "locationRefused",
  "approximateOnly",
  "locationOff",
]);

const RESULTS: Partial<Record<SessionVariant, TestResult[]>> = {
  running: testsFixtures.running,
  failedMidway: testsFixtures.failedMidway,
  done: testsFixtures.done,
  replaced: testsFixtures.replaced,
};

function currentSession(variant: SessionVariant): FieldSession | null {
  if (NO_SESSION.has(variant)) return null;
  if (variant === "paused") return { ...runningSession, state: "paused" };
  if (variant === "savedSession")
    return {
      ...runningSession,
      state: "saved",
      stopped_at: "2026-11-18T05:36:00Z",
    };
  return runningSession;
}

function seedSaved(db: LocalDb, session: FieldSession): void {
  db.sessions.set(session.id, session);
  db.results.set(session.id, testsFixtures.done);
  db.marked.set(session.id, markedFixture);
  db.sync.set(session.id, { state: "waiting", reason: null });
}

export function seedLocalDb(db: LocalDb, variant: SessionVariant): void {
  const current = currentSession(variant);
  if (current) {
    db.sessions.set(current.id, current);
    db.results.set(current.id, RESULTS[variant] ?? []);
    db.marked.set(current.id, [
      ...markedFixture,
      {
        number: 2,
        taken_at: "2026-11-18T05:35:00Z",
        cell: "NR_0412_2",
        rsrp: -91,
      },
    ]);
  }
  seedSaved(db, {
    ...runningSession,
    id: sessionIds.savedOnK3,
    state: "saved",
    started_at: "2026-11-18T04:58:00Z",
    stopped_at: "2026-11-18T05:31:00Z",
  });
  seedSaved(db, {
    ...runningSession,
    id: sessionIds.waitingOnK8,
    visit_id: "019a8f02-1c3d-7e4f-8a5b-6c7d8e9f0a14",
    state: "saved",
    started_at: "2026-11-17T13:35:00Z",
    stopped_at: "2026-11-17T14:07:00Z",
  });
}

export const SITE_OF: Record<string, string> = {
  [visitIds.site0412]: "0412",
  [visitIds.site0388]: "0388",
  [visitIds.site0174]: "0174",
  "019a8f02-1c3d-7e4f-8a5b-6c7d8e9f0a14": "0614",
};
// Seeds the mock local store for each fixture: the visit's current session and its results, and the saved sessions K3 and K8 open.
