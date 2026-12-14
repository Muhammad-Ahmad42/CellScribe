import { clockFixtures } from "@/lib/mock/clock.fixtures";

import type { TodayVisits, Visit, VisitChange } from "../schemas/visit";
import {
  cells0174,
  cells0388,
  cells0412,
  points0174,
  points0388,
  points0412,
  routePlan,
  standardPlan,
} from "./visit-parts.fixtures";

const DOWNLOADED = "2026-11-18T05:12:00Z";

const visit0412: Visit = {
  id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e02",
  site: { code: "0412" },
  due_at: "2026-11-18T06:30:00Z",
  kind: "issue",
  reason: "Open issue on NR_0412_2",
  state: "assigned",
  finished_at: null,
  cells: cells0412,
  complaint: null,
  change: null,
  plan: standardPlan("0412", points0412),
  sessions: [],
  allowed_actions: ["record"],
  map_tiles: "ready",
};

const visit0388: Visit = {
  ...visit0412,
  id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e03",
  site: { code: "0388" },
  due_at: "2026-11-18T08:00:00Z",
  kind: "complaint",
  reason: "Complaint · Canal Street",
  cells: cells0388,
  complaint: {
    place: "Canal Street",
    summary: "Slow mobile data in the evenings",
    from_day: "2026-11-15",
    to_day: "2026-11-17",
    received_at: "2026-11-17T13:45:00Z",
  },
  plan: standardPlan("0388", points0388),
};

const change0174: VisitChange = {
  id: "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  summary: "X2 link repaired on ring R-12",
  ticket_ref: "CR-2291",
  done_at: "2026-11-18T04:00:00Z",
  phase: "validation",
  baseline: {
    recorded_at: "2026-11-17T12:10:00Z",
    by_name: "Hamza Qureshi",
    point_count: 4,
  },
};

const visit0174: Visit = {
  ...visit0412,
  id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e04",
  site: { code: "0174" },
  due_at: "2026-11-18T11:00:00Z",
  kind: "change",
  reason: "Change validation",
  cells: cells0174,
  change: change0174,
  plan: standardPlan("0174", points0174),
};

const session0412 = {
  id: "019a9b10-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  started_at: "2026-11-18T05:05:00Z",
  ended_at: "2026-11-18T05:28:00Z",
  plan_name: "Standard test",
  sync_state: "saved" as const,
};

const testedPoints = points0412.map((point, index) =>
  index === 0
    ? { ...point, tested_at: "2026-11-18T05:12:00Z" }
    : index === 1
      ? { ...point, tested_at: "2026-11-18T05:24:00Z" }
      : point,
);

const inProgress: Visit = {
  ...visit0412,
  state: "in_progress",
  plan: standardPlan("0412", testedPoints),
  sessions: [session0412],
  allowed_actions: ["record", "finish"],
};

function day(visits: Visit[], extra: Partial<TodayVisits> = {}): TodayVisits {
  return {
    as_of: clockFixtures.referenceMorning,
    visits,
    download: {
      cursor: "eyJzaW5jZSI6IjIwMjYtMTEtMTgifQ",
      last_download_at: DOWNLOADED,
    },
    ...extra,
  };
}

const three = [visit0412, visit0388, visit0174];

export const visitsFixtures = {
  today: day(three),
  empty: day([]),
  notYetDownloaded: day([], {
    download: { cursor: null, last_download_at: null },
  }),
  stale: day(three, {
    download: {
      cursor: "eyJzaW5jZSI6IjIwMjYtMTEtMTcifQ",
      last_download_at: "2026-11-17T13:05:00Z",
    },
  }),
  partial: day([visit0412, visit0388, { ...visit0174, plan: null }]),
  offline: day(
    three.map((visit) => ({ ...visit, map_tiles: "missing" as const })),
  ),
  noPermission: day(three.map((visit) => ({ ...visit, allowed_actions: [] }))),
  inProgress: day([inProgress, visit0388, visit0174]),
  finished: day([
    {
      ...inProgress,
      state: "done",
      finished_at: "2026-11-18T05:36:00Z",
      allowed_actions: [],
    },
    visit0388,
    visit0174,
  ]),
  baselineVisit: day([
    visit0412,
    visit0388,
    {
      ...visit0174,
      change: { ...change0174, phase: "baseline", baseline: null },
    },
  ]),
  routeVisit: day([visit0412, { ...visit0388, plan: routePlan }, visit0174]),
  noBaseline: day([
    visit0412,
    visit0388,
    { ...visit0174, change: { ...change0174, baseline: null } },
  ]),
} satisfies Record<string, TodayVisits>;

export type VisitsFixture = keyof typeof visitsFixtures;
export const visitIds = {
  site0412: visit0412.id,
  site0388: visit0388.id,
  site0174: visit0174.id,
};
// Visit fixtures for K2 and K3: the three visits of 18 Nov 2026 and their variants.
