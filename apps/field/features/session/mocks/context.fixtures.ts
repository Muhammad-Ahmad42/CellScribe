import type {
  Environment,
  FieldSession,
  TestPoint,
  VisitContext,
} from "../schemas/session";

export const sessionIds = {
  running: "019a9b20-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  savedOnK3: "019a9b10-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  waitingOnK8: "019a93c1-5e2f-7a10-9b3c-4d5e6f708192",
} as const;

export const visitIds = {
  site0412: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e02",
  site0388: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e03",
  site0174: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e04",
} as const;

export const environmentFixture: Environment = {
  platform: "android",
  location: "granted",
  phone_state: "granted",
  notifications: true,
  connection: "online",
  battery_start_pct: 88,
  battery_pct: 82,
  battery_saver: false,
  moving: true,
  accuracy_m: 6,
  phone: { model: "Pixel 8", os_version: "14" },
  server: { name: "North region speed test", state: "ok" },
  access: "ok",
};

export const runningSession: FieldSession = {
  id: sessionIds.running,
  visit_id: visitIds.site0412,
  state: "recording",
  started_at: "2026-11-18T05:31:00Z",
  stopped_at: null,
  synced_at: null,
  samples: 412,
  marked: 2,
};

function points(site: string, distances: number[]): TestPoint[] {
  return distances.map((distance, index) => ({
    id: `point-${site}-${index + 1}`,
    number: index + 1,
    distance_m: distance,
    radius_m: 50,
  }));
}

const PLAN: NonNullable<VisitContext["plan"]> = {
  name: "Standard test",
  mode: "points",
  tests: ["download", "upload", "latency", "web"],
};

function context(
  visitId: string,
  site: string,
  distances: number[],
): VisitContext {
  return {
    visit_id: visitId,
    site_code: site,
    workspace_name: "North region",
    plan: PLAN,
    points: points(site, distances),
    open_issue: null,
    session: null,
    environment: environmentFixture,
  };
}

export const contextFixtures: Record<string, VisitContext> = {
  [visitIds.site0412]: {
    ...context(visitIds.site0412, "0412", [12, 140, 230]),
    open_issue: {
      cell: "NR_0412_2",
      kpi_name: "PSCell change success",
      severity: "critical",
    },
    session: runningSession,
  },
  [visitIds.site0388]: context(visitIds.site0388, "0388", [40, 310]),
  [visitIds.site0174]: context(visitIds.site0174, "0174", [20, 160, 240, 380]),
};
// Visit context fixtures for K4 and K5: Site 0412's points 12, 140 and 230 m away, its recording session, and the phone's defaults.
