import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import type { MembershipOptions } from "../schemas/invitation-schema";

const MVP_ROLES = [
  { key: "workspace_admin", label: "Workspace admin" },
  { key: "manager", label: "Manager" },
  { key: "reviewer", label: "Reviewer" },
  { key: "engineer", label: "Engineer" },
  { key: "care_agent", label: "Care agent" },
  { key: "viewer", label: "Viewer" },
];

const FIELD_ROLE = { key: "field_engineer", label: "Field engineer" };

const north = { id: NORTH.id, name: NORTH.name, role_options: MVP_ROLES };
const south = { id: SOUTH.id, name: SOUTH.name, role_options: MVP_ROLES };

export const invitationOptionsFixtures = {
  sampleTelecom: { workspaces: [north, south] },
  fieldOn: {
    workspaces: [
      {
        ...north,
        role_options: [
          ...MVP_ROLES.slice(0, 4),
          FIELD_ROLE,
          ...MVP_ROLES.slice(4),
        ],
      },
      south,
    ],
  },
  oneWorkspace: { workspaces: [north] },
} satisfies Record<string, MembershipOptions>;

export type InvitationOptionsFixture = keyof typeof invitationOptionsFixtures;
// O12's options fixtures: Sample Telecom's two workspaces, Field engineer on in North region, and an organisation with one workspace.
