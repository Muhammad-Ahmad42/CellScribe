import { getPermissionsAsync } from "expo-notifications";

import { openDb } from "@/lib/db";

import {
  fieldSessionSchema,
  type Environment,
  type FieldSession,
  type VisitContext,
} from "../schemas/session";
import * as location from "./location.device";
import {
  connectionNow,
  phoneFacts,
  platform,
  readVisitHead,
  workspaceName,
  type VisitHead,
} from "./local-db.visit";

const POINT_RADIUS_M = 25;

async function environmentNow(): Promise<Environment> {
  const notifications = await getPermissionsAsync().catch(() => null);
  return {
    platform: platform(),
    location: await location.checkLocation(),
    phone_state: await location.checkPhoneState(),
    notifications: notifications?.granted ?? false,
    connection: await connectionNow(),
    battery_start_pct: 100,
    battery_pct: 100,
    battery_saver: false,
    moving: false,
    accuracy_m: 0,
    phone: phoneFacts(),
    server: null,
    access: "ok",
  };
}

async function liveSession(visitId: string): Promise<FieldSession | null> {
  const rows = await (await openDb()).sessions.where("visit_id", visitId);
  const sessions = rows.flatMap((row) => {
    const parsed = fieldSessionSchema.safeParse(row.data);
    return parsed.success ? [parsed.data] : [];
  });
  return (
    sessions.find(
      (session) => session.state === "recording" || session.state === "paused",
    ) ?? null
  );
}

function openIssueOf(visit: VisitHead): VisitContext["open_issue"] {
  const cell = visit.cells.find((entry) => entry.open_issue !== null);
  return cell?.open_issue ? { cell: cell.name, ...cell.open_issue } : null;
}

export async function readContext(
  visitId: string,
): Promise<VisitContext | null> {
  const visit = await readVisitHead(visitId);
  if (!visit) return null;
  return {
    visit_id: visitId,
    site_code: visit.site.code,
    workspace_name: workspaceName(),
    plan: visit.plan
      ? {
          name: visit.plan.name,
          mode: visit.plan.mode,
          tests: visit.plan.tests,
        }
      : null,
    points: (visit.plan?.points ?? []).map((point) => ({
      id: point.id,
      number: point.number,
      distance_m: 0,
      radius_m: POINT_RADIUS_M,
    })),
    open_issue: openIssueOf(visit),
    session: await liveSession(visitId),
    environment: await environmentNow(),
  };
}
// K4 and K5's visit context in live mode: the plan and points from the stored visit, the running session, and the phone's permissions.
