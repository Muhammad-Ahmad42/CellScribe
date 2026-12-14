import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { buildMe } from "./build-me";
import { meFixtures } from "./me.fixtures";
import { NORTH, SOUTH } from "./mock-directory";
import { capabilitiesOf, rolePreset } from "./role-presets";

const readExample = (name: string) =>
  readFileSync(
    resolve(process.cwd(), `../../packages/contracts/openapi/examples/${name}`),
    "utf8",
  );

const EXAMPLE = readExample("me-mvp-release.yaml");
const V1_EXAMPLE = readExample("me-v1-release.yaml");

const names = (list: string) =>
  list
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);

function exampleCapabilities(role: string, example = EXAMPLE): string[] {
  const list = new RegExp(`role: ${role}\\s+capabilities:\\s*\\[([^\\]]*)\\]`);
  return names(list.exec(example)?.[1] ?? "");
}

function exampleFlags(
  anchor: string,
  example: string,
): Record<string, boolean> {
  const map = new RegExp(`${anchor}\\s*\\{([^}]*)\\}`);
  const pairs = names(map.exec(example)?.[1] ?? "").map((pair) =>
    pair.split(":").map((part) => part.trim()),
  );
  return Object.fromEntries(pairs.map(([name, on]) => [name, on === "true"]));
}

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

describe("meFixtures (C1 §6)", () => {
  it("is the export's person: Muhammad Aziz, MA, Manager of North, Viewer of South", () => {
    const { user, workspaces } = meFixtures.twoWorkspaces;
    expect(user.display_name).toBe("Muhammad Aziz");
    expect(initials(user.display_name)).toBe("MA");
    expect(workspaces.map(({ name, role }) => [name, role])).toEqual([
      ["North region", "Manager"],
      ["South region", "Viewer"],
    ]);
  });

  it("reuses the contract example's IDs", () => {
    for (const id of [NORTH.id, SOUTH.id, meFixtures.twoWorkspaces.user.id]) {
      expect(EXAMPLE).toContain(id);
      expect(V1_EXAMPLE).toContain(id);
    }
  });

  it("equals the API's V1 answer in the contract example: capabilities, flags and standing", () => {
    const { organisations, workspaces } = meFixtures.twoWorkspaces;
    const [north, south] = workspaces;
    expect(north?.capabilities).toEqual(
      exampleCapabilities("Manager", V1_EXAMPLE),
    );
    expect(south?.capabilities).toEqual(
      exampleCapabilities("Viewer", V1_EXAMPLE),
    );
    const flags = exampleFlags("&v1-workspace-flags", V1_EXAMPLE);
    expect(north?.flags).toEqual(flags);
    expect(south?.flags).toEqual(flags);
    expect(organisations[0]?.capabilities).toEqual(["roles.read"]);
    expect(organisations[0]?.flags).toEqual(
      exampleFlags(
        "is_admin: false\\s+capabilities: \\[roles.read\\]\\s+flags:",
        V1_EXAMPLE,
      ),
    );
  });

  it("serves V1 by default: every V1 flag on, every V2 flag off, installs-only off", () => {
    const flags = meFixtures.twoWorkspaces.workspaces[0]?.flags ?? {};
    const organisationFlags = meFixtures.twoWorkspaces.organisations[0]?.flags;
    const off = Object.entries({ ...flags, ...organisationFlags })
      .filter(([, on]) => !on)
      .map(([name]) => name)
      .sort();
    expect(off).toEqual(
      [
        "anomaly_detection",
        "change_proposals",
        "energy_advisor",
        "field_kit",
        "self_hosted",
        "white_label",
      ].sort(),
    );
  });

  it("holds the contract example's capability sets at MVP", () => {
    const [north, south] = meFixtures.mvpRelease.workspaces;
    expect(north?.capabilities).toEqual(exampleCapabilities("Manager"));
    expect(south?.capabilities).toEqual(exampleCapabilities("Viewer"));
    expect(meFixtures.mvpRelease.organisations[0]?.capabilities).toEqual([
      "roles.read",
    ]);
  });

  it("turns every flag off at MVP and the V1 flags on at V1", () => {
    const flagsAt = (me: typeof meFixtures.twoWorkspaces) =>
      me.workspaces[0]?.flags ?? {};
    expect(Object.values(flagsAt(meFixtures.mvpRelease))).not.toContain(true);
    expect(flagsAt(meFixtures.managerV1).web_workspace).toBe(true);
    expect(flagsAt(meFixtures.managerV1).energy_advisor).toBe(false);
  });

  it("gives the engineer no approval decisions, as engineerNoApprovals", () => {
    const capabilities =
      meFixtures.engineerNoApprovals.workspaces[0]?.capabilities;
    expect(capabilities).toContain("files.upload");
    expect(
      capabilities?.some((name) => name.startsWith("approvals.decide")),
    ).toBe(false);
  });

  it("gives the care agent complaints but not settings", () => {
    const capabilities = meFixtures.careAgent.workspaces[0]?.capabilities;
    expect(capabilities).toEqual(
      expect.arrayContaining(["complaints.reply", "approvals.read"]),
    );
    expect(capabilities).not.toContain("settings.read");
  });

  it("makes the organisation admin Workspace admin of North only", () => {
    const { user, organisations, workspaces } = meFixtures.orgAdmin;
    expect(user.display_name).toBe("Layla Haddad");
    expect(organisations[0]?.is_admin).toBe(true);
    expect(organisations[0]?.capabilities).toContain("users.manage");
    expect(workspaces.map(({ name, role }) => [name, role])).toEqual([
      ["North region", "Workspace admin"],
    ]);
  });

  it("leaves the organisation admin with no membership without workspaces", () => {
    const { organisations, workspaces } = meFixtures.orgAdminNoMembership;
    expect(workspaces).toEqual([]);
    expect(organisations[0]?.capabilities).toContain("workspaces.read");
  });

  it("puts the preset's role in the chosen workspace", () => {
    const me = buildMe({
      preset: "reviewer",
      workspaceId: SOUTH.id,
      release: "v1",
    });
    expect(me.workspaces.map(({ role }) => role)).toEqual([
      "Viewer",
      "Reviewer",
    ]);
  });

  it("holds one workspace for O1's one-workspace state", () => {
    const { workspaces } = meFixtures.oneWorkspace;
    expect(workspaces.map(({ name, role }) => [name, role])).toEqual([
      ["North region", "Manager"],
    ]);
  });

  it("holds eight or more distinct workspaces for O1's search form (P95)", () => {
    const { workspaces } = meFixtures.manyWorkspaces;
    expect(workspaces.length).toBeGreaterThanOrEqual(8);
    expect(new Set(workspaces.map(({ id }) => id)).size).toBe(
      workspaces.length,
    );
    expect(workspaces.every(({ name }) => name.endsWith(" region"))).toBe(true);
    expect(workspaces.slice(0, 2).map(({ id }) => id)).toEqual([
      NORTH.id,
      SOUTH.id,
    ]);
  });

  it("holds a person with no membership who is not an organisation admin (06 §3.3)", () => {
    const { user, organisations, workspaces } = meFixtures.noMembership;
    expect(user.display_name).toBe("Muhammad Aziz");
    expect(workspaces).toEqual([]);
    expect(organisations[0]).toMatchObject({
      is_admin: false,
      capabilities: [],
    });
  });

  it("falls back to the manager preset for a name it does not know", () => {
    expect(rolePreset("nobody")).toEqual(rolePreset("manager"));
  });

  it("gives a workspace role only J4's roles.read in its organisation (P76)", () => {
    expect(capabilitiesOf("MG", "v2", "organisation")).toEqual(["roles.read"]);
    expect(capabilitiesOf("CA", "mvp", "organisation")).toEqual(["roles.read"]);
    expect(capabilitiesOf("OA", "v2", "workspace")).toEqual([]);
  });
});
describe("meFixtures.designedShell (C1 AC1)", () => {
  it("is the V1 manager in North with field and manager_pages off", () => {
    const [north] = meFixtures.designedShell.workspaces;
    expect(north?.name).toBe("North region");
    expect(north?.flags).toMatchObject({ field: false, manager_pages: false });
    expect(north?.flags).toMatchObject({ changes: true });
    expect(north?.capabilities).toEqual(
      meFixtures.twoWorkspaces.workspaces[0]?.capabilities,
    );
  });

  it("turns change_proposals on for E7's captures (P119, E7-Q6)", () => {
    const [north] = meFixtures.designedShellChanges.workspaces;
    expect(north?.flags).toMatchObject({
      field: false,
      manager_pages: false,
      change_proposals: true,
    });
    expect(meFixtures.designedShell.workspaces[0]?.flags).toMatchObject({
      change_proposals: false,
    });
  });
});
// Fixture test of meFixtures: the export's person, the contract example's IDs and capability sets, and each role and release.
