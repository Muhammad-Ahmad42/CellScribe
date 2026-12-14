import type { TodayVisits, Visit, VisitPoint } from "../schemas/visit";

const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

export function nextVisit(visits: Visit[]): Visit | null {
  return visits.find((visit) => visit.state !== "done") ?? null;
}

export function isStale(data: TodayVisits): boolean {
  const last = data.download.last_download_at;
  if (!last) return false;
  return Date.parse(data.as_of) - Date.parse(last) > STALE_AFTER_MS;
}

export function untestedPoints(visit: Visit): VisitPoint[] {
  return visit.plan?.points.filter((point) => point.tested_at === null) ?? [];
}

export type VisitBar = {
  primary: "start" | "validate" | "finish";
  secondary: "start" | null;
  blocked: "noPlan" | "noPermission" | null;
};

export function visitBar(visit: Visit): VisitBar | null {
  if (visit.state === "done") return null;
  const blocked = !visit.allowed_actions.includes("record")
    ? "noPermission"
    : visit.plan
      ? null
      : "noPlan";
  if (visit.sessions.length > 0 && visit.allowed_actions.includes("finish")) {
    return { primary: "finish", secondary: "start", blocked };
  }
  if (visit.change?.phase === "validation")
    return { primary: "validate", secondary: "start", blocked };
  return { primary: "start", secondary: null, blocked };
}
// Display rules for K2 and K3: the next visit not done, the 12-hour stale limit, untested points, and the action bar's buttons.
