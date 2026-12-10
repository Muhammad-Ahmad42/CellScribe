import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { MOCK_WORKSPACES } from "@/lib/session/mocks/mock-directory";
import {
  joinMockWorkspace,
  resetMockJoined,
} from "@/lib/session/mocks/mock-joined";
import {
  mockMember,
  mockOrganisationCan,
} from "@/lib/session/mocks/mock-member";

import type {
  OrganisationWorkspace,
  OrganisationWorkspacePage,
  WorkspaceLoadBrief,
} from "../schemas/organisation-workspaces-schema";
import { requireMockCapability } from "./organisation-mock-state";
import {
  alreadyWorkspaceAdmin,
  assignForbidden,
  assignMfaRequired,
  loadFixtures,
  workspacesFixtures,
} from "./organisation-workspaces.fixtures";

const SOURCE = "workspaces";
const PAGE_SIZE = 50;
const answers = createMockIdempotency<OrganisationWorkspace>();
const NOT_FOUND = appError("not_found", { status: 404, title: "Not found" });

const LOADS: Readonly<Record<string, WorkspaceLoadBrief>> = {
  workspacesAnalysing: loadFixtures.analysing,
  workspacesAnalysisFailed: loadFixtures.failed,
  workspacesLoadFailed: loadFixtures.loadFailed,
  workspacesPartialFiles: loadFixtures.partial,
  workspacesNotArrived: loadFixtures.notArrived,
  workspacesStale: loadFixtures.stale,
};

const ROWS: Readonly<Record<string, OrganisationWorkspace[]>> = {
  workspacesLong: workspacesFixtures.long,
  workspacesNoAdmin: workspacesFixtures.noAdmin,
  workspacesLoadFailedOne: workspacesFixtures.loadFailedOne,
};

const REFUSALS = {
  assignAdminTimeout: problemFixtures.timeout,
  assignAdminForbidden: assignForbidden,
  assignAdminConflict: alreadyWorkspaceAdmin,
  assignAdminRateLimited: problemFixtures.rateLimited,
  assignAdminMfaRequired: assignMfaRequired,
} as const;

const variant = () => variantFor(SOURCE) ?? "";

function loadOf(row: OrganisationWorkspace) {
  if (row.load_unavailable === "error") {
    return { load: null, load_unavailable: "error" } as const;
  }
  const load = LOADS[variant()] ?? row.load ?? loadFixtures.analysed;
  return { load, load_unavailable: null };
}

function asSeen(row: OrganisationWorkspace, canManage: boolean) {
  const offered = canManage ? row.allowed_actions : [];
  if (!MOCK_WORKSPACES.some(({ id }) => id === row.id)) {
    return { ...row, allowed_actions: offered };
  }
  if (mockMember(row.id)) {
    return { ...row, ...loadOf(row), is_member: true, allowed_actions: [] };
  }
  return {
    ...row,
    load: null,
    load_unavailable: "not_member",
    is_member: false,
    allowed_actions: canManage ? ["assign_me_admin"] : [],
  } satisfies OrganisationWorkspace;
}

function rowsOf(organisationId: string): OrganisationWorkspace[] {
  const canManage = mockOrganisationCan(organisationId, "members.manage");
  const rows = ROWS[variant()] ?? workspacesFixtures.sampleTelecom;
  return rows.map((row) => asSeen(row, canManage === true));
}

export function mockWorkspacePage(
  organisationId: string,
  cursor?: string | null,
): OrganisationWorkspacePage {
  requireMockCapability(organisationId, "workspaces.read");
  const rows = rowsOf(organisationId);
  const start = cursor ? Number.parseInt(cursor, 10) || 0 : 0;
  const end = start + PAGE_SIZE;
  const next_cursor = end < rows.length ? String(end) : null;
  return { data: rows.slice(start, end), next_cursor };
}

export function assignMockAdmin(
  organisationId: string,
  workspaceId: string,
  userId: string,
  idempotencyKey: string,
): OrganisationWorkspace {
  requireMockCapability(organisationId, "members.manage");
  const refusal = REFUSALS[variant() as keyof typeof REFUSALS];
  if (refusal) throw structuredClone(refusal);
  return answers.run(idempotencyKey, { workspaceId, userId }, () => {
    const workspace = MOCK_WORKSPACES.find(({ id }) => id === workspaceId);
    if (!workspace) throw structuredClone(NOT_FOUND);
    if (mockMember(workspaceId)) throw structuredClone(alreadyWorkspaceAdmin);
    joinMockWorkspace(workspace);
    const row = rowsOf(organisationId).find(({ id }) => id === workspaceId);
    if (!row) throw structuredClone(NOT_FOUND);
    return row;
  });
}

function reshaped(
  organisationId: string,
  change: (row: OrganisationWorkspace) => OrganisationWorkspace,
): OrganisationWorkspacePage {
  const page = mockWorkspacePage(organisationId);
  return { ...page, data: page.data.map(change) };
}

export const mockStalePage = (organisationId: string) =>
  reshaped(organisationId, (row) =>
    row.is_member ? { ...row, load: loadFixtures.stale } : row,
  );

export const mockPartialPage = (organisationId: string) =>
  reshaped(organisationId, (row) =>
    row.is_member ? { ...row, load: null, load_unavailable: "error" } : row,
  );

export function resetMockOrganisationWorkspaces(): void {
  answers.reset();
  resetMockJoined();
}
// Mock only: I1's list as an organisation admin sees it, members' loads only, paged by 50, and "Add me as its admin" under its key.
