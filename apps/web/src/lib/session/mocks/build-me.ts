import type { components } from "@cellscribe/contracts";

import { type Release, releaseDefaults } from "@/config/flags";

import type { RoleCode } from "./capability-grants";
import {
  LONG_NAME_MEMBER,
  LONG_NAME_WORKSPACES,
  MANY_LONG_NAME_WORKSPACES,
} from "./long-names";
import { MANY_WORKSPACES } from "./many-workspaces";
import { withMockProfile } from "./mock-profile";
import { mockCreatedWorkspaces } from "./mock-created";
import { mockJoinedWorkspaces } from "./mock-joined";
import { mockStartRoute } from "./mock-start-route";
import { withMockWorkspaceSettings } from "./mock-workspace-settings";
import {
  MEMBER,
  MOCK_WORKSPACES,
  type MockWorkspace,
  NORTH,
  ORGANISATION,
  ORGANISATION_ADMIN,
} from "./mock-directory";
import { capabilitiesOf, ROLE_DISPLAY, rolePreset } from "./role-presets";

type Me = components["schemas"]["Me"];
type MeWorkspace = components["schemas"]["MeWorkspace"];
type MeOrganisation = components["schemas"]["MeOrganisation"];

export const ME_SHAPES = [
  "twoWorkspaces",
  "oneWorkspace",
  "manyWorkspaces",
  "noMembership",
  "longNames",
  "manyLongNames",
  "designedShell",
  "designedShellChanges",
  "selfHosted",
] as const;

export type MeShape = (typeof ME_SHAPES)[number];

export interface MeRecipe {
  preset: string;
  workspaceId: string | null;
  release: Release;
  shape?: MeShape;
}

const DIRECTORIES: Readonly<Record<MeShape, readonly MockWorkspace[]>> = {
  twoWorkspaces: MOCK_WORKSPACES,
  oneWorkspace: [NORTH],
  manyWorkspaces: MANY_WORKSPACES,
  noMembership: [],
  longNames: LONG_NAME_WORKSPACES,
  manyLongNames: MANY_LONG_NAME_WORKSPACES,
  designedShell: MOCK_WORKSPACES,
  designedShellChanges: MOCK_WORKSPACES,
  selfHosted: MOCK_WORKSPACES,
};

const DESIGNED_SHELL_OFF = ["field", "manager_pages"];

export function meShapeOf(variant: string | null): MeShape {
  return ME_SHAPES.find((shape) => shape === variant) ?? "twoWorkspaces";
}

function membership(
  workspace: MockWorkspace,
  role: RoleCode,
  release: Release,
  shape?: MeShape,
): MeWorkspace {
  const flags = releaseDefaults(release, "workspace");
  if (shape === "designedShell" || shape === "designedShellChanges") {
    for (const name of DESIGNED_SHELL_OFF) Reflect.set(flags, name, false);
  }
  if (shape === "designedShellChanges") {
    Reflect.set(flags, "change_proposals", true);
  }
  const capabilities = capabilitiesOf(role, release, "workspace");
  return {
    ...withMockWorkspaceSettings(workspace),
    organisation_id: ORGANISATION.id,
    role: ROLE_DISPLAY[role],
    capabilities,
    assigned_only: role === "CA",
    flags,
    start_route: mockStartRoute(workspace.id, capabilities, flags),
  };
}

function memberships({ preset, workspaceId, release, shape }: MeRecipe) {
  const { role, onlyMembership } = rolePreset(preset);
  const directory = DIRECTORIES[shape ?? "twoWorkspaces"];
  if (role === null || directory.length === 0) return [];
  const chosen = directory.find(({ id }) => id === workspaceId) ?? NORTH;
  return directory.flatMap((workspace) => {
    if (workspace.id === chosen.id) {
      return [membership(workspace, role, release, shape)];
    }
    return onlyMembership ? [] : [membership(workspace, "VW", release, shape)];
  });
}

const createdMemberships = (release: Release) =>
  [...mockCreatedWorkspaces(), ...mockJoinedWorkspaces()].map((workspace) =>
    membership(workspace, "WA", release),
  );

function organisation(
  holder: RoleCode | null,
  release: Release,
  selfHosted = false,
): MeOrganisation {
  const flags = releaseDefaults(release, "organisation");
  if (selfHosted && release !== "mvp") Reflect.set(flags, "self_hosted", true);
  return {
    ...ORGANISATION,
    is_admin: holder === "OA",
    capabilities: holder ? capabilitiesOf(holder, release, "organisation") : [],
    flags,
  };
}

export function buildMe(recipe: MeRecipe): Me {
  const { role, organisationAdmin } = rolePreset(recipe.preset);
  const admin = recipe.shape !== "noMembership" && organisationAdmin;
  const created = admin ? createdMemberships(recipe.release) : [];
  const workspaces = [...memberships(recipe), ...created];
  const holder = admin ? "OA" : workspaces.length ? role : null;
  const long = recipe.shape === "longNames" || recipe.shape === "manyLongNames";
  return {
    user: withMockProfile(
      admin ? ORGANISATION_ADMIN : long ? LONG_NAME_MEMBER : MEMBER,
    ),
    organisations: [
      organisation(holder, recipe.release, recipe.shape === "selfHosted"),
    ],
    workspaces,
    support_grants: [],
  };
}

export function withoutCapabilities(me: Me): Me {
  return {
    ...me,
    organisations: me.organisations.map((each) => ({
      ...each,
      capabilities: [],
    })),
    workspaces: me.workspaces.map((each) => ({ ...each, capabilities: [] })),
  };
}
// Mock only: GET /v1/me from the toolbar's role preset, workspace, release and variant; members hold the organisation's roles.read.
