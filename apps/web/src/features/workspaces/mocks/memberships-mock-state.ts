import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { mockOrganisationCan } from "@/lib/session/mocks/mock-member";

import type {
  Membership,
  MembershipCreate,
  MembershipEnded,
  MembershipOptions,
  MembershipPage,
  PersonContact,
} from "../schemas/workspace-access-schema";
import {
  AZIZ,
  BILAL,
  LAYLA,
  membershipOptionsFixtures,
} from "./memberships.fixtures";
import { ACCESS_SOURCE, failAccess } from "./workspace-access-problems";
import {
  ACCESS_ADD_FAILURES,
  ACCESS_ROW_FAILURES,
} from "./workspace-access-variants";
import { variantRows } from "./workspace-access-rows";

const created = createMockIdempotency<Membership>();
const ended = createMockIdempotency<MembershipEnded>();
const mock = { rows: null as Membership[] | null, seed: "", made: 0 };

const variant = () => variantFor(ACCESS_SOURCE) ?? "";

function rows(): Membership[] {
  if (mock.rows === null || mock.seed !== variant()) {
    mock.seed = variant();
    mock.rows = variantRows(mock.seed);
  }
  return mock.rows;
}

function guard(organisationId: string) {
  if (mockOrganisationCan(organisationId, "members.manage") === false) {
    failAccess("forbidden");
  }
}

const ordered = (items: Membership[]) =>
  [...items].sort(
    (a, b) =>
      a.workspace.name.localeCompare(b.workspace.name) ||
      a.user.display_name.localeCompare(b.user.display_name),
  );

export function mockMembershipPage(
  organisationId: string,
  query: { workspace: string | null; limit: number; cursor: string | null },
): MembershipPage {
  guard(organisationId);
  const { workspace, limit, cursor } = query;
  const known = mockAccessOptions(organisationId).workspaces;
  if (workspace && !known.some(({ id }) => id === workspace)) {
    failAccess("roleNotOffered");
  }
  const items = ordered(rows()).filter(
    (row) => !workspace || row.workspace.id === workspace,
  );
  const start = Number(cursor?.replace("offset-", "") ?? 0) || 0;
  const end = start + limit;
  return {
    data: structuredClone(items.slice(start, end)),
    next_cursor: end < items.length ? `offset-${end}` : null,
  };
}

export function mockAccessOptions(organisationId: string): MembershipOptions {
  guard(organisationId);
  if (variant() === "accessOptionsError") failAccess("timeout");
  const named = variant() === "accessFieldOn" ? "fieldOn" : "sampleTelecom";
  return structuredClone(membershipOptionsFixtures[named]);
}

export function mockCandidates(
  organisationId: string,
  workspace: string,
): PersonContact[] {
  guard(organisationId);
  if (variant() === "accessOptionsError") failAccess("timeout");
  if (variant() === "accessNoCandidates") return [];
  const holding = new Set(
    rows()
      .filter((row) => row.workspace.id === workspace)
      .map((row) => row.user.id),
  );
  return [LAYLA, BILAL, AZIZ].filter(({ id }) => !holding.has(id));
}

function addRow(organisationId: string, body: MembershipCreate): Membership {
  const space = mockAccessOptions(organisationId).workspaces.find(
    ({ id }) => id === body.workspace_id,
  );
  const role = space?.role_options.find(({ key }) => key === body.role);
  if (!space || !role) failAccess("roleNotOffered");
  const user = [LAYLA, BILAL, AZIZ].find(({ id }) => id === body.user_id);
  if (!user) failAccess("roleNotOffered");
  const holds = rows().some(
    (row) => row.user.id === user.id && row.workspace.id === space.id,
  );
  if (holds) failAccess("membershipExists");
  mock.made += 1;
  const row: Membership = {
    id: `019a8c80-0000-7000-8000-${String(mock.made).padStart(12, "0")}`,
    user,
    workspace: { id: space.id, name: space.name },
    role,
    started_at: new Date(now()).toISOString(),
    version: "1",
    devices: [],
    allowed_actions: ["change_role", "end"],
    withheld_actions: [],
  };
  mock.rows = [...rows(), row];
  return row;
}

export function addMockMembership(
  organisationId: string,
  body: MembershipCreate,
  key: string,
): Membership {
  guard(organisationId);
  const refused = ACCESS_ADD_FAILURES[variant()];
  if (refused) failAccess(refused);
  return structuredClone(
    created.run(key, body, () => addRow(organisationId, body)),
  );
}

function rowFor(organisationId: string, membershipId: string): Membership {
  guard(organisationId);
  const refused = ACCESS_ROW_FAILURES[variant()];
  if (refused) failAccess(refused);
  const row = rows().find(({ id }) => id === membershipId);
  if (!row) failAccess("notFound");
  return row;
}

export function changeMockRole(
  organisationId: string,
  membershipId: string,
  role: string,
  ifMatch: string | null,
): Membership {
  const row = rowFor(organisationId, membershipId);
  if (ifMatch !== `"${row.version}"`) failAccess("contentChanged");
  if (!row.allowed_actions.includes("change_role")) {
    failAccess("lastWorkspaceAdmin");
  }
  const space = mockAccessOptions(organisationId).workspaces.find(
    ({ id }) => id === row.workspace.id,
  );
  const next = space?.role_options.find(({ key }) => key === role);
  if (!next) failAccess("roleNotOffered");
  const changed = { ...row, role: next, version: String(+row.version + 1) };
  mock.rows = rows().map((each) => (each.id === row.id ? changed : each));
  return structuredClone(changed);
}

export function endMockMembership(
  organisationId: string,
  membershipId: string,
  key: string,
): MembershipEnded {
  return ended.run(key, { membershipId }, () => {
    const row = rowFor(organisationId, membershipId);
    if (!row.allowed_actions.includes("end")) failAccess("lastWorkspaceAdmin");
    mock.rows = rows().filter(({ id }) => id !== row.id);
    const at = new Date(now()).toISOString();
    return { id: row.id, ended_at: at, devices_revoked: row.devices.length };
  });
}

export function resetMockMemberships(): void {
  mock.rows = null;
  mock.seed = "";
  mock.made = 0;
  created.reset();
  ended.reset();
}

// Mock only: one memberships state for I2's list, choices and writes, with Idempotency-Keys, If-Match and the toolbar's variants.
