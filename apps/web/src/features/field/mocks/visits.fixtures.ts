import type { Visit, VisitPage, VisitWithheld } from "../schemas/visits-schema";
import {
  build,
  hasSessions,
  session,
  sessionId,
} from "./visits-build.fixtures";
import type { Seed } from "./visits-build.fixtures";
import { HAMZA, OMAR } from "./visits-people.fixtures";

export { hasSessions };

export const planWithheld: VisitWithheld = {
  action: "plan",
  code: "missing_capability",
  reason: "Engineers plan and assign visits",
  required_roles: ["Engineer"],
};

export const SESSION_IDS = {
  arriving0233: sessionId(1),
  routeRiverside: sessionId(2),
  baseline0174: sessionId(3),
  first0412: sessionId(4),
  second0412: sessionId(5),
} as const;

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
    change: "validation",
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
    change: "baseline",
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
  removed: [],
  sync_cursor: null,
  allowed_actions: ["plan"],
  withheld_actions: [],
};
// Mock only: K13's shared visits (K13 §6): five on 18 Nov, two on 17 Nov and one on 16 Nov, and 55 more for the paging variant.
