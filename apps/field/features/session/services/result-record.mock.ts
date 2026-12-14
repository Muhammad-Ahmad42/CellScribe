import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock, wait } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";

import { contextFixtures } from "../mocks/context.fixtures";
import { pointMeta, testsFixtures } from "../mocks/tests.fixtures";
import type {
  PointResult,
  SessionResult,
  SyncStep,
  TestResult,
} from "../schemas/results";
import type { FieldSession } from "../schemas/session";
import { db, environmentNow } from "./context-service.mock";
import { SITE_OF } from "./seed.mock";
import { currentVariant } from "./variant.mock";

export const SYNC_DELAY_MS = 1200;
const LOST_AT = "2026-11-18T05:39:46Z";

const READ_FAILURES = {
  error: problemFixtures.serverError,
  revoked: problemFixtures.deviceRevoked,
};

function pointsOf(session: FieldSession, results: TestResult[]): PointResult[] {
  const planned = contextFixtures[session.visit_id]?.points ?? [];
  const ids = [...new Set(results.map((result) => result.point_id))];
  return ids.map((id) => {
    const own = results.filter((result) => result.point_id === id);
    const number = Number(id.split("-").at(-1)) || 1;
    const meta = pointMeta[number - 1];
    return {
      id,
      number,
      taken_at: meta?.taken_at ?? own[0]?.ended_at ?? session.started_at,
      accuracy_m: meta?.accuracy_m ?? environmentNow().accuracy_m,
      distance_m:
        meta?.distance_m ??
        planned.find((point) => point.id === id)?.distance_m ??
        0,
      results: own,
    };
  });
}

function build(session: FieldSession): SessionResult {
  const environment = environmentNow();
  const results =
    currentVariant() === "noResults"
      ? []
      : (db().results.get(session.id) ?? []);
  return {
    session,
    site_code: SITE_OF[session.visit_id] ?? "",
    workspace_name: "North region",
    plan_name: "Standard test",
    point_count: contextFixtures[session.visit_id]?.points.length ?? 3,
    phone: environment.phone,
    server_name: environment.server?.name ?? null,
    battery_used_pct: environment.battery_start_pct - environment.battery_pct,
    points: pointsOf(session, results),
    marked: db().marked.get(session.id) ?? [],
    sync: db().sync.get(session.id) ?? null,
    environment,
  };
}

export function readResults(sessionId: string): Promise<TestResult[]> {
  return runMock(() => db().results.get(sessionId) ?? [], {});
}

export function saveResult(
  sessionId: string,
  result: TestResult,
): Promise<TestResult> {
  return runMock(() => {
    const earlier = (db().results.get(sessionId) ?? []).map((row) =>
      row.point_id === result.point_id && row.kind === result.kind
        ? { ...row, replaced: true }
        : row,
    );
    db().results.set(sessionId, [...earlier, result]);
    return result;
  }, {});
}

export type RunSeed = {
  results: TestResult[];
  live: {
    kind: TestResult["kind"];
    elapsed_s: number;
    live_value: number;
  } | null;
  lostAt: string | null;
};

export function readRun(sessionId: string | null): Promise<RunSeed> {
  return runMock(() => {
    const variant = currentVariant();
    return {
      results: sessionId ? (db().results.get(sessionId) ?? []) : [],
      live: variant === "running" ? testsFixtures.runningLive : null,
      lostAt: variant === "failedMidway" ? LOST_AT : null,
    };
  }, {});
}

export function readSessionResult(
  sessionId: string,
): Promise<SessionResult | null> {
  return runMock(() => {
    const session = db().sessions.get(sessionId);
    return session ? build(session) : null;
  }, READ_FAILURES);
}

function firstStep(): { state: SyncStep; reason: string | null } {
  if (currentScenario() === "offline")
    return { state: "waiting", reason: null };
  if (currentVariant() === "waitingForWifi")
    return { state: "waitingForWifi", reason: null };
  if (currentVariant() === "uploadFailed")
    return { state: "failed", reason: problemFixtures.batchRefused.title };
  return { state: "uploading", reason: null };
}

export function saveSession(
  sessionId: string,
  now: string,
): Promise<SessionResult> {
  return runMock(
    () => {
      const session = db().sessions.get(sessionId);
      if (!session) throw new Error("missing session");
      const saved: FieldSession = {
        ...session,
        state: "saved",
        stopped_at: session.stopped_at ?? now,
      };
      db().sessions.set(sessionId, saved);
      db().sync.set(sessionId, firstStep());
      return build(saved);
    },
    { revoked: problemFixtures.deviceRevoked },
  );
}

export async function followSync(
  sessionId: string,
  now: string,
): Promise<SessionResult | null> {
  await wait(SYNC_DELAY_MS);
  const session = db().sessions.get(sessionId);
  if (!session || db().sync.get(sessionId)?.state !== "uploading")
    return session ? build(session) : null;
  const synced: FieldSession = { ...session, state: "synced", synced_at: now };
  db().sessions.set(sessionId, synced);
  db().sync.set(sessionId, { state: "synced", reason: null });
  return build(synced);
}
// The phone's results on mock data: each test's result as it ends, one session's results per point, saving it, and its upload.
