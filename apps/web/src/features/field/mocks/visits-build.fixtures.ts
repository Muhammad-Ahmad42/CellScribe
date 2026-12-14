import type {
  Visit,
  VisitPerson,
  VisitSession,
  VisitWithheld,
} from "../schemas/visits-schema";
import { cellOf, R12_CHANGE_ID, STANDARD_PLAN } from "./visits-people.fixtures";
import {
  changeDetailOf,
  complaintOf,
  pointsOf,
  routeOf,
  siteOf,
  STANDARD_TESTS,
  visitCellOf,
} from "./visits-phone.fixtures";

export const hasSessions: VisitWithheld = {
  action: "reassign",
  code: "has_sessions",
  reason: "This visit has sessions already.",
  required_roles: [],
};

const id = (n: number) =>
  `019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e${String(n).padStart(2, "0")}`;
export const sessionId = (n: number) =>
  `019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e${String(n).padStart(2, "0")}`;

export type Seed = Pick<Visit, "day" | "due_at" | "reason" | "kind"> & {
  n: number;
  site: { code: string };
  cells: string[];
  assignee: VisitPerson | null;
  point_count: number;
  where?: Visit["where"];
  sessions?: VisitSession[];
  change?: "baseline" | "validation";
};

export const session = (
  n: number,
  [from, to]: [string, string | null],
  upload: VisitSession["upload"] = "complete",
  phase: VisitSession["phase"] = null,
): VisitSession => ({
  id: sessionId(n),
  started_at: from,
  ended_at: to,
  upload,
  phase,
  last_received_at: to ?? from,
});

function stateOf(seed: Seed): Visit["state"] {
  if (!seed.assignee) return "not_assigned";
  const sessions = seed.sessions ?? [];
  if (!sessions.length) return "assigned";
  return sessions.every(({ upload }) => upload === "complete")
    ? "done"
    : "in_progress";
}

export function build(seed: Seed): Visit {
  const sessions = seed.sessions ?? [];
  const locked = sessions.length > 0;
  const state = stateOf(seed);
  const route = seed.where === "route";
  return {
    id: id(seed.n),
    day: seed.day,
    due_at: seed.due_at,
    finished_at: state === "done" ? (sessions.at(-1)?.ended_at ?? null) : null,
    site: siteOf(seed.site.code),
    cells: seed.cells.map((name) => visitCellOf(cellOf(name))),
    kind: seed.kind,
    reason: seed.reason,
    complaint: seed.kind === "complaint" ? complaintOf(seed.reason) : null,
    change: seed.change
      ? changeDetailOf(
          {
            id: R12_CHANGE_ID,
            summary: "X2 link repaired on ring R-12",
            ticket_ref: "CR-2291",
          },
          seed.change,
        )
      : null,
    test_plan: { ...STANDARD_PLAN },
    tests: [...STANDARD_TESTS],
    where: seed.where ?? "points",
    point_count: seed.point_count,
    points: route ? [] : pointsOf(seed.n, seed.site.code, seed.point_count),
    route: route ? routeOf(seed.site.code) : null,
    state,
    assignee: seed.assignee,
    sessions,
    version: 1,
    allowed_actions: locked ? [] : [seed.assignee ? "reassign" : "assign"],
    withheld_actions: locked ? [hasSessions] : [],
  };
}
// Mock only: builds one K13 visit from a seed, with its site, cells, complaint, change, points, route, state and actions.
