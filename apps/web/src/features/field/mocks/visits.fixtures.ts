import type {
  Visit,
  VisitPage,
  VisitPerson,
  VisitSession,
  VisitWithheld,
} from "../schemas/visits-schema";
import {
  cellOf,
  HAMZA,
  OMAR,
  R12_CHANGE_ID,
  STANDARD_PLAN,
} from "./visits-people.fixtures";

export const hasSessions: VisitWithheld = {
  action: "reassign",
  code: "has_sessions",
  reason: "This visit has sessions already.",
  required_roles: [],
};

export const planWithheld: VisitWithheld = {
  action: "plan",
  code: "missing_capability",
  reason: "Engineers plan and assign visits",
  required_roles: ["Engineer"],
};

const id = (n: number) =>
  `019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e${String(n).padStart(2, "0")}`;
const sessionId = (n: number) =>
  `019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e${String(n).padStart(2, "0")}`;

export const SESSION_IDS = {
  arriving0233: sessionId(1),
  routeRiverside: sessionId(2),
  baseline0174: sessionId(3),
  first0412: sessionId(4),
  second0412: sessionId(5),
} as const;

type Seed = Pick<Visit, "day" | "due_at" | "site" | "reason" | "kind"> & {
  n: number;
  cells: string[];
  assignee: VisitPerson | null;
  point_count: number;
  where?: Visit["where"];
  sessions?: VisitSession[];
  change?: boolean;
};

const session = (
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

function build(seed: Seed): Visit {
  const sessions = seed.sessions ?? [];
  const locked = sessions.length > 0;
  return {
    id: id(seed.n),
    day: seed.day,
    due_at: seed.due_at,
    site: seed.site,
    cells: seed.cells.map((name) => {
      const { id: cell, name: cellName } = cellOf(name);
      return { id: cell, name: cellName };
    }),
    kind: seed.kind,
    reason: seed.reason,
    change: seed.change
      ? {
          id: R12_CHANGE_ID,
          summary: "X2 link repaired on ring R-12",
          ticket_ref: "CR-2291",
        }
      : null,
    test_plan: { ...STANDARD_PLAN },
    where: seed.where ?? "points",
    point_count: seed.point_count,
    state: stateOf(seed),
    assignee: seed.assignee,
    sessions,
    version: 1,
    allowed_actions: locked ? [] : [seed.assignee ? "reassign" : "assign"],
    withheld_actions: locked ? [hasSessions] : [],
  };
}

const SEEDS: readonly Seed[] = [
  {
    n: 1,
    day: "2026-11-18",
    due_at: "2026-11-18T05:00:00Z",
    site: { code: "0233" },
    cells: ["NR_0233_1", "NR_0233_2"],
    kind: "complaint",
    reason: "Complaint · Station Square",
    assignee: OMAR,
    point_count: 0,
    where: "route",
    sessions: [session(1, ["2026-11-18T05:05:00Z", null], "receiving")],
  },
  {
    n: 2,
    day: "2026-11-18",
    due_at: "2026-11-18T06:30:00Z",
    site: { code: "0412" },
    cells: ["NR_0412_1", "NR_0412_2", "NR_0412_3"],
    kind: "issue",
    reason: "Open issue on NR_0412_2",
    assignee: HAMZA,
    point_count: 0,
  },
  {
    n: 3,
    day: "2026-11-18",
    due_at: "2026-11-18T08:00:00Z",
    site: { code: "0388" },
    cells: ["NR_0388_1", "NR_0388_2"],
    kind: "complaint",
    reason: "Complaint · Canal Street",
    assignee: HAMZA,
    point_count: 2,
  },
  {
    n: 4,
    day: "2026-11-18",
    due_at: "2026-11-18T11:00:00Z",
    site: { code: "0174" },
    cells: ["NR_0174_1", "NR_0174_2", "NR_0174_3"],
    kind: "change",
    reason: "Change validation · CR-2291, X2 link repaired on ring R-12",
    assignee: HAMZA,
    point_count: 4,
    change: true,
  },
  {
    n: 5,
    day: "2026-11-18",
    due_at: "2026-11-18T13:00:00Z",
    site: { code: "0415" },
    cells: ["NR_0415_1"],
    kind: "issue",
    reason: "Open issue on NR_0415_1",
    assignee: null,
    point_count: 0,
  },
  {
    n: 6,
    day: "2026-11-17",
    due_at: "2026-11-17T07:00:00Z",
    site: { code: "0227" },
    cells: ["NR_0227_1", "NR_0227_2"],
    kind: "complaint",
    reason: "Complaint · Sector 7, Riverside",
    assignee: OMAR,
    point_count: 0,
    where: "route",
    sessions: [session(2, ["2026-11-17T07:10:00Z", "2026-11-17T07:52:00Z"])],
  },
  {
    n: 7,
    day: "2026-11-17",
    due_at: "2026-11-17T12:00:00Z",
    site: { code: "0174" },
    cells: ["NR_0174_1", "NR_0174_2", "NR_0174_3"],
    kind: "change",
    reason: "Change validation · CR-2291",
    assignee: HAMZA,
    point_count: 4,
    change: true,
    sessions: [
      session(
        3,
        ["2026-11-17T12:10:00Z", "2026-11-17T12:52:00Z"],
        "complete",
        "before",
      ),
    ],
  },
  {
    n: 8,
    day: "2026-11-16",
    due_at: "2026-11-16T10:00:00Z",
    site: { code: "0412" },
    cells: ["NR_0412_1", "NR_0412_2", "NR_0412_3"],
    kind: "issue",
    reason: "Open issue on NR_0412_2",
    assignee: OMAR,
    point_count: 0,
    sessions: [
      session(4, ["2026-11-16T10:05:00Z", "2026-11-16T10:40:00Z"]),
      session(5, ["2026-11-16T11:00:00Z", "2026-11-16T11:35:00Z"]),
    ],
  },
];

export const visitsAll: readonly Visit[] = SEEDS.map(build);

export const LONG_FROM = 100;

export function longVisits(): Visit[] {
  return Array.from({ length: 55 }, (_, index) =>
    build({
      n: LONG_FROM + index,
      day: "2026-11-18",
      due_at: `2026-11-18T${String(3 + (index % 17)).padStart(2, "0")}:${index % 2 ? "30" : "00"}:00Z`,
      site: { code: "0388" },
      cells: ["NR_0388_1"],
      kind: "complaint",
      reason: `Complaint · Street ${index + 1}`,
      assignee: HAMZA,
      point_count: 0,
    }),
  );
}

export const visitsPageEmpty: VisitPage = {
  data: [],
  next_cursor: null,
  total: 0,
  day: "2026-11-18",
  counts: { all: 0, not_assigned: 0, assigned: 0, in_progress: 0, done: 0 },
  allowed_actions: ["plan"],
  withheld_actions: [],
};
// Mock only: K13's shared visits (K13 §6): five on 18 Nov, two on 17 Nov and one on 16 Nov, and 55 more for the paging variant.
