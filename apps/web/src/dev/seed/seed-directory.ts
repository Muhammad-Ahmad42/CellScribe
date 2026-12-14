import { membershipsFixtures } from "@/features/workspaces/mocks/memberships.fixtures";
import { usersFixtures } from "@/features/admin/mocks/users.fixtures";
import {
  MOCK_WORKSPACES,
  ORGANISATION,
} from "@/lib/session/mocks/mock-directory";

import type {
  SeedMembership,
  SeedOrgAdmin,
  SeedOrganisation,
  SeedPerson,
  SeedWorkspace,
} from "./seed-types";

const DATA_REGION = "eu";
const rows = membershipsFixtures.sampleTelecom;

export const organisations = (): SeedOrganisation[] => [
  { id: ORGANISATION.id, name: ORGANISATION.name, kind: "operator" },
];

export const workspaces = (): SeedWorkspace[] =>
  MOCK_WORKSPACES.map(({ id, name, time_zone }) => ({
    id,
    organisation_id: ORGANISATION.id,
    name,
    time_zone,
    data_region: DATA_REGION,
  }));

export function people(): SeedPerson[] {
  const seen = new Map<string, SeedPerson>();
  for (const { user } of rows) {
    seen.set(user.id, {
      id: user.id,
      display_name: user.display_name,
      email: user.email,
      locale: "en",
    });
  }
  return [...seen.values()];
}

export const memberships = (): SeedMembership[] =>
  rows.map((row) => ({
    person: row.user.id,
    workspace: row.workspace.id,
    role: row.role.key,
    started_at: row.started_at,
    active: true,
  }));

export const orgAdmins = (): SeedOrgAdmin[] =>
  usersFixtures.sampleTelecom.data
    .filter((user) => user.is_org_admin)
    .map((user) => ({ organisation: ORGANISATION.id, person: user.id }));
// The organisation, workspaces, people, memberships and organisation admins of Sample Telecom, read from the fixtures.
