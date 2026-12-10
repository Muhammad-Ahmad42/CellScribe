import {
  MEMBER,
  NORTH,
  ORGANISATION_ADMIN,
  SOUTH,
} from "@/lib/session/mocks/mock-directory";

import type {
  OrganisationUser,
  OrganisationUserPage,
} from "../schemas/users-schema";

type Seed = Pick<OrganisationUser, "id" | "display_name" | "email"> &
  Partial<OrganisationUser>;

const LAYLA_REF = { id: ORGANISATION_ADMIN.id, name: "Layla Haddad" };

export const userId = (index: number) =>
  `019a8c64-0000-7000-8000-${index.toString(16).padStart(12, "0")}`;

const inNorth = (role: string) => ({
  workspace_id: NORTH.id,
  workspace_name: NORTH.name,
  role,
});
const inSouth = (role: string) => ({
  workspace_id: SOUTH.id,
  workspace_name: SOUTH.name,
  role,
});

export function userOf(seed: Seed): OrganisationUser {
  return {
    is_org_admin: false,
    memberships: [],
    state: "active",
    deactivated_at: null,
    deactivated_by: null,
    devices: [],
    approver_duties: [],
    allowed_actions: ["deactivate"],
    withheld_actions: [],
    ...seed,
  };
}

const BILAL = userOf({
  id: "019a8c62-3c4d-7e5f-8a61-728394a5b6c7",
  display_name: "Bilal Ahmed",
  email: "bilal.ahmed@example.com",
  memberships: [inNorth("Manager")],
});

const LAYLA = userOf({
  id: ORGANISATION_ADMIN.id,
  display_name: ORGANISATION_ADMIN.display_name,
  email: ORGANISATION_ADMIN.email,
  is_org_admin: true,
  memberships: [inNorth("Workspace admin")],
  allowed_actions: [],
  withheld_actions: [
    {
      action: "deactivate",
      code: "own_account",
      reason: "You can't deactivate your own account.",
      required_roles: [],
    },
  ],
});

const MUHAMMAD = userOf({
  id: MEMBER.id,
  display_name: MEMBER.display_name,
  email: MEMBER.email,
  memberships: [inNorth("Manager"), inSouth("Viewer")],
  approver_duties: [
    {
      workspace_id: NORTH.id,
      workspace_name: NORTH.name,
      item_types: ["notes", "reports"],
    },
  ],
});

const SAMI = userOf({
  id: "019a8c63-4d5e-7f60-9b72-8394a5b6c7d8",
  display_name: "Sami Rahman",
  email: "sami.rahman@example.com",
  memberships: [inSouth("Workspace admin")],
});

const NOOR = userOf({
  id: userId(1),
  display_name: "Noor Siddiqui",
  email: "noor.siddiqui@example.com",
  is_org_admin: true,
  allowed_actions: [],
  withheld_actions: [
    {
      action: "deactivate",
      code: "organisation_admin",
      reason: "The CellScribe team manages organisation admins.",
      required_roles: [],
    },
  ],
});

const HAMZA = userOf({
  id: userId(2),
  display_name: "Hamza Qureshi",
  email: "hamza.qureshi@example.com",
  state: "deactivated",
  deactivated_at: "2026-11-19T07:15:00Z",
  deactivated_by: LAYLA_REF,
  allowed_actions: ["reactivate"],
});

const IMRAN = userOf({
  id: userId(3),
  display_name: "Imran Javed",
  email: "imran.javed@example.com",
  memberships: [inNorth("Field engineer")],
  devices: [
    { model: "Samsung Galaxy XCover7", last_synced_at: "2026-11-17T12:40:00Z" },
    { model: "Nokia XR21", last_synced_at: null },
  ],
});

const page = (data: OrganisationUser[]): OrganisationUserPage => ({
  data,
  next_cursor: null,
  total: data.length,
});

const ROLES = ["Engineer", "Reviewer", "Manager", "Viewer", "Care agent"];

function longRow(index: number): OrganisationUser {
  const number = String(index + 1).padStart(2, "0");
  const role = ROLES[index % ROLES.length] ?? "Viewer";
  return userOf({
    id: userId(100 + index),
    display_name: `Member ${number}`,
    email: `member.${number}@example.com`,
    memberships: [index % 2 ? inSouth(role) : inNorth(role)],
  });
}

const byName = (people: OrganisationUser[]) =>
  [...people].sort((a, b) => a.display_name.localeCompare(b.display_name));

export const USERS_LONG_COUNT = 60;

export const usersFixtures = {
  sampleTelecom: page([BILAL, LAYLA, MUHAMMAD, SAMI]),
  allStates: page(byName([BILAL, LAYLA, MUHAMMAD, SAMI, NOOR, HAMZA, IMRAN])),
  long: page([
    LAYLA,
    ...Array.from({ length: USERS_LONG_COUNT - 1 }, (_, i) => longRow(i)),
  ]),
} satisfies Record<string, OrganisationUserPage>;

export { LAYLA_REF };
// J3's people fixtures, all fake: Sample Telecom's four, every state (deactivated, no workspace, phones), and 60 for paging.
