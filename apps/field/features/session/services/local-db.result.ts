import { openDb, type OutboxItem } from "@/lib/db";

import type {
  PointResult,
  SessionResult,
  SyncStep,
  TestResult,
} from "../schemas/results";
import type { FieldSession } from "../schemas/session";
import {
  connectionNow,
  phoneFacts,
  platform,
  readVisitHead,
  workspaceName,
  type VisitHead,
} from "./local-db.visit";

type Marked = SessionResult["marked"][number];

function syncOf(item: OutboxItem | undefined): SessionResult["sync"] {
  if (!item) return null;
  if (item.state === "done") return { state: "synced", reason: null };
  if (item.state === "failed")
    return { state: "failed", reason: item.failure?.detail ?? null };
  const state: SyncStep = item.stage === "session" ? "waiting" : "uploading";
  return { state, reason: null };
}

function pointsOf(
  session: FieldSession,
  results: TestResult[],
  visit: VisitHead | null,
): PointResult[] {
  const ids = [...new Set(results.map((result) => result.point_id))];
  return ids.map((id, index) => {
    const own = results.filter((result) => result.point_id === id);
    const planned = visit?.plan?.points.find((point) => point.id === id);
    return {
      id,
      number: planned?.number ?? index + 1,
      taken_at: own[0]?.ended_at ?? session.started_at,
      accuracy_m: 0,
      distance_m: 0,
      results: own,
    };
  });
}

async function markedOf(sessionId: string): Promise<Marked[]> {
  const rows = await (await openDb()).marked.where("session_id", sessionId);
  return rows.map((row) => row.data as Marked);
}

export async function buildSessionResult(
  session: FieldSession,
  results: TestResult[],
): Promise<SessionResult> {
  const repos = await openDb();
  const visit = await readVisitHead(session.visit_id);
  const item = (await repos.outbox.where("ref_id", session.id)).at(-1);
  return {
    session,
    site_code: visit?.site.code ?? "",
    workspace_name: workspaceName(),
    plan_name: visit?.plan?.name ?? "",
    point_count: visit?.plan?.points.length ?? 0,
    phone: phoneFacts(),
    server_name: null,
    battery_used_pct: 0,
    points: pointsOf(session, results, visit),
    marked: await markedOf(session.id),
    sync: syncOf(item),
    environment: {
      platform: platform(),
      connection: await connectionNow(),
      access: "ok",
    },
  };
}
// One session's result built from the encrypted store: its points and tests, marked points, the visit's facts and its place in the outbox.
