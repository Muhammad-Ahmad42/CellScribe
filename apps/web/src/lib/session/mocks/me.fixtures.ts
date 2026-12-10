import type { components } from "@cellscribe/contracts";

import { buildMe, type MeShape } from "./build-me";
import { NORTH } from "./mock-directory";

type Me = components["schemas"]["Me"];

const inNorth = (preset: string, release: "mvp" | "v1" = "v1"): Me =>
  buildMe({ preset, workspaceId: NORTH.id, release });

const shaped = (shape: MeShape, preset = "manager"): Me =>
  buildMe({ preset, workspaceId: NORTH.id, release: "v1", shape });

const twoWorkspaces = inNorth("manager");

export const meFixtures = {
  twoWorkspaces,
  engineerNoApprovals: inNorth("engineer"),
  careAgent: inNorth("care_agent"),
  orgAdmin: inNorth("org_admin"),
  setupAdmin: inNorth("org_admin", "mvp"),
  workspaceAdminOnly: inNorth("workspace_admin", "mvp"),
  orgAdminNoMembership: inNorth("org_admin_no_membership"),
  orgAdminSaas: inNorth("org_admin"),
  orgAdminSelfHosted: shaped("selfHosted", "org_admin"),
  mvpRelease: inNorth("manager", "mvp"),
  managerV1: twoWorkspaces,
  oneWorkspace: shaped("oneWorkspace"),
  manyWorkspaces: shaped("manyWorkspaces"),
  noMembership: shaped("noMembership"),
  designedShell: shaped("designedShell"),
  designedShellChanges: shaped("designedShellChanges"),
  longNames: shaped("longNames"),
  manyLongNames: shaped("manyLongNames"),
} satisfies Record<string, Me>;

export type MeFixture = keyof typeof meFixtures;
// The /v1/me fixtures of C1 §6 and O1: Muhammad Aziz as Manager of North and Viewer of South; role, release and membership variants.
