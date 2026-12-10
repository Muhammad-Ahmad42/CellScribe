import { describe, expect, it } from "vitest";

import { accessFor, hrefFor } from "@/lib/navigation";
import type { Me, SessionScope } from "@/lib/session";
import { withoutAdmin } from "@/lib/navigation/mocks/nav-test-kit";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";

import { testFrameWords } from "./frame-test-kit";
import { settingsMenuGroups } from "./use-settings-menu";

const words = testFrameWords();
const north: SessionScope = { workspaceId: NORTH.id };
const organisation: SessionScope = { organisationId: ORGANISATION.id };

function groups(me: Me, page: SessionScope | null, frame: SessionScope | null) {
  return settingsMenuGroups(
    {
      me,
      frameScope: frame,
      pageScope: page,
      frameAccess: accessFor(me, frame),
    },
    words,
    "settings.general",
  );
}

describe("C1 settings menu lists only the pages the person may open (AC25)", () => {
  it("shows its three groups in order for an organisation admin", () => {
    const found = groups(meFixtures.orgAdmin, north, north);
    expect(found.map(({ title }) => title)).toEqual([
      "Workspace",
      "Organisation",
      "Your account",
    ]);
    const general = found[0]?.entries[0];
    expect(general).toMatchObject({
      label: "Workspace settings",
      current: true,
    });
    expect(general?.href).toBe(
      hrefFor("settings.general", { workspaceId: NORTH.id }),
    );
  });

  it("shows a care agent J4 alone in the organisation group (P76)", () => {
    const found = groups(meFixtures.careAgent, north, north);
    const inOrganisation = found.find(({ id }) => id === "organisation");
    expect(inOrganisation?.entries.map(({ label }) => label)).toEqual([
      "Roles and permissions",
    ]);
    expect(found.map(({ id }) => id)).toContain("account");
  });

  it("gives an organisation admin with no membership their organisation's group on an account page", () => {
    const found = groups(meFixtures.orgAdminNoMembership, null, null);
    const inOrganisation = found.find(({ id }) => id === "organisation");
    expect(inOrganisation?.entries.length).toBeGreaterThan(0);
    expect(inOrganisation?.entries[0]?.href).toContain(ORGANISATION.id);
    expect(found.map(({ id }) => id)).toEqual(["organisation", "account"]);
  });

  it("leaves out the organisation group for someone who may open none of it", () => {
    const found = groups(withoutAdmin(meFixtures.careAgent), north, north);
    expect(found.map(({ id }) => id)).toEqual(["account"]);
  });

  it("reads the organisation group in the path on organisation pages (P53)", () => {
    const found = groups(meFixtures.orgAdmin, organisation, north);
    const inOrganisation = found.find(({ id }) => id === "organisation");
    expect(inOrganisation?.entries.map(({ href }) => href)).toContain(
      hrefFor("organisation.workspaces", { organisationId: ORGANISATION.id }),
    );
    expect(found.find(({ id }) => id === "workspace")).toBeDefined();
  });

  it("holds no workspace group without a membership", () => {
    const found = groups(
      meFixtures.orgAdminNoMembership,
      organisation,
      organisation,
    );
    expect(found.map(({ id }) => id)).toEqual(["organisation", "account"]);
  });
});
// Unit tests of the settings menu's groups: their order, what a role may open, the path's organisation, and no membership.
