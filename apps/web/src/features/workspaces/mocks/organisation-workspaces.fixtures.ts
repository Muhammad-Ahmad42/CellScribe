import { appError, MFA_REQUIRED } from "@/lib/errors";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import type {
  OrganisationWorkspace,
  WorkspaceLoadBrief,
} from "../schemas/organisation-workspaces-schema";

const analysed: WorkspaceLoadBrief = {
  state: "analysed",
  day: "2026-11-17",
  finished_at: "2026-11-18T03:38:00Z",
  files_loaded: 4,
  files_expected: 4,
  last_day: "2026-11-17",
};

export const loadFixtures = {
  analysed,
  analysing: { ...analysed, state: "analysing", finished_at: null },
  failed: { ...analysed, state: "analysis_failed", finished_at: null },
  loadFailed: { ...analysed, state: "load_failed", finished_at: null },
  partial: { ...analysed, state: "partial", files_loaded: 3 },
  notArrived: {
    ...analysed,
    state: "not_arrived",
    day: null,
    finished_at: null,
    files_loaded: null,
  },
  stale: {
    ...analysed,
    state: "stale",
    day: "2026-11-15",
    last_day: "2026-11-15",
    finished_at: "2026-11-16T03:41:00Z",
  },
} satisfies Record<string, WorkspaceLoadBrief>;

export const northRow: OrganisationWorkspace = {
  ...NORTH,
  operator_name: "Sample Telecom",
  region: "North",
  people_count: 3,
  admin_count: 1,
  is_member: true,
  load: analysed,
  load_unavailable: null,
  allowed_actions: [],
  withheld_actions: [],
};

export const southRow: OrganisationWorkspace = {
  ...SOUTH,
  operator_name: "Sample Telecom",
  region: "South",
  people_count: 2,
  admin_count: 1,
  is_member: false,
  load: null,
  load_unavailable: "not_member",
  allowed_actions: ["assign_me_admin"],
  withheld_actions: [],
};

const REGIONS = ["North", "South", "East", "West", "Central", "Coast"];

function longRow(index: number): OrganisationWorkspace {
  const serial = String(index + 1).padStart(2, "0");
  const region = REGIONS[index % REGIONS.length] ?? "North";
  const member = index % 3 === 0;
  return {
    id: `019a6f40-0000-7000-8000-0000000000${serial}`,
    name: `${region} region ${serial}`,
    operator_name: index % 2 ? "Sample Mobile" : "Sample Telecom",
    region,
    time_zone: "Asia/Riyadh",
    people_count: (index * 7) % 23,
    admin_count: index % 11 === 5 ? 0 : 1,
    is_member: member,
    load: member ? analysed : null,
    load_unavailable: member ? null : "not_member",
    allowed_actions: member ? [] : ["assign_me_admin"],
    withheld_actions: [],
  };
}

export const workspacesFixtures = {
  sampleTelecom: [northRow, southRow],
  long: Array.from({ length: 60 }, (_, index) => longRow(index)),
  empty: [],
  noAdmin: [northRow, { ...southRow, admin_count: 0 }],
  loadFailedOne: [
    { ...northRow, load: null, load_unavailable: "error" },
    southRow,
  ],
} satisfies Record<string, OrganisationWorkspace[]>;

const TRACE = "5e7a9c1b3d5f7e9a1c3e5a7c9e1b3d5f";

export const alreadyWorkspaceAdmin = appError("conflict", {
  status: 409,
  type: "/problems/already-workspace-admin",
  title: "Already the workspace's admin",
  traceId: TRACE,
});

export const assignForbidden = appError("permission", {
  status: 403,
  title: "Not allowed",
  traceId: TRACE,
  safeToRetry: true,
  requiredRoles: ["Organisation admin"],
});

export const assignMfaRequired = appError("permission", {
  status: 403,
  type: MFA_REQUIRED,
  title: "A fresh two-step check is needed",
  traceId: TRACE,
  requiredRoles: [],
});
// I1's fixtures (I1 §6): North and South of Sample Telecom, each load state, 60 rows, no admin, one failed load, and the 403 and 409.
