import { describe, expect, it } from "vitest";

import { navEntry } from "@/config/navigation";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";

import { accessFor, firstAllowed, routeAccess, scopeFor } from "./access";
import {
  inNorth,
  inOrganisation,
  NORTH,
  ORGANISATION,
  preset,
  SOUTH,
} from "./mocks/nav-test-kit";

describe("C1 route access: allowed, A8 or A9 (06 §3.3, §8)", () => {
  const manager = inNorth(meFixtures.managerV1);

  it("allows a page whose capability and flag the person holds", () => {
    expect(routeAccess(navEntry("approvals.queue"), manager)).toBe("allowed");
    expect(routeAccess(navEntry("account.profile"), manager)).toBe("allowed");
  });

  it("answers denied (A8) for a missing capability", () => {
    const fieldEngineer = inNorth(preset("field_engineer"));
    expect(routeAccess(navEntry("approvals.queue"), fieldEngineer)).toBe(
      "denied",
    );
    expect(routeAccess(navEntry("settings.serviceHealth"), manager)).toBe(
      "denied",
    );
  });

  it("answers missing (A9) for a flag that is off, before the capability", () => {
    const mvp = inNorth(meFixtures.mvpRelease);
    expect(routeAccess(navEntry("worklist.issues"), mvp)).toBe("missing");
    const careAgentMvp = inNorth(preset("care_agent", "mvp"));
    expect(routeAccess(navEntry("manager.overview"), careAgentMvp)).toBe(
      "missing",
    );
  });

  it("answers missing (A9) for a workspace or an organisation that is not in /v1/me, never A8", () => {
    const stranger = accessFor(meFixtures.managerV1, { workspaceId: "ws-x" });
    expect(stranger.member).toBe(false);
    expect(routeAccess(navEntry("approvals.queue"), stranger)).toBe("missing");
    const otherOrganisation = accessFor(meFixtures.orgAdmin, {
      organisationId: "org-x",
    });
    expect(routeAccess(navEntry("organisation.users"), otherOrganisation)).toBe(
      "missing",
    );
    expect(routeAccess(null, manager)).toBe("missing");
  });

  it("reads organisation capabilities through the workspace's organisation", () => {
    const admin = inNorth(meFixtures.orgAdmin);
    expect(routeAccess(navEntry("organisation.users"), admin)).toBe("allowed");
    expect(routeAccess(navEntry("organisation.users"), manager)).toBe("denied");
  });

  it("takes an entry's scope from the address", () => {
    const params = { workspaceId: SOUTH.id, organisationId: ORGANISATION.id };
    expect(scopeFor(navEntry("reports.list"), params)).toEqual({
      workspaceId: SOUTH.id,
    });
    expect(scopeFor(navEntry("organisation.roles"), params)).toEqual({
      organisationId: ORGANISATION.id,
    });
    expect(scopeFor(navEntry("onboarding.welcome"), params)).toEqual({
      organisationId: ORGANISATION.id,
    });
    expect(scopeFor(navEntry("account.profile"), params)).toBeNull();
    expect(scopeFor(navEntry("onboarding.chooseWorkspace"), params)).toBeNull();
  });
});

describe("C1 opens an area at its first entry the person may open (C1 AC5)", () => {
  it("opens F8 for a care agent's Email agent, and J1 for their Settings", () => {
    const careAgent = inNorth(meFixtures.careAgent);
    expect(firstAllowed("emailAgent", careAgent)?.id).toBe(
      "emailAgent.complaints",
    );
    expect(firstAllowed("settings", careAgent)?.id).toBe("account.profile");
  });

  it("opens F1 and J6 for a manager, and J1 or the organisation's first page for an admin with no membership", () => {
    const manager = inNorth(meFixtures.managerV1);
    expect(firstAllowed("emailAgent", manager)?.id).toBe("emailAgent.overview");
    expect(firstAllowed("settings", manager)?.id).toBe("settings.general");
    const admin = inOrganisation(meFixtures.orgAdminNoMembership);
    expect(firstAllowed("settings", admin)?.id).toBe("account.profile");
    expect(firstAllowed("settings", admin, "organisation")?.id).toBe(
      "onboarding.organisation",
    );
    expect(firstAllowed("home", admin)).toBeNull();
  });

  it("lands Settings on the account before the organisation, though J4 is open to every member (ADR 0015 §6)", () => {
    const careAgent = inNorth(meFixtures.careAgent);
    expect(firstAllowed("settings", careAgent)?.id).toBe("account.profile");
    expect(firstAllowed("settings", careAgent, "organisation")?.id).toBe(
      "organisation.roles",
    );
  });

  it("opens nothing for an area whose flag is off", () => {
    const mvp = inNorth(meFixtures.mvpRelease);
    expect(firstAllowed("worklist", mvp)).toBeNull();
    expect(firstAllowed("managerPages", mvp)).toBeNull();
    expect(firstAllowed("home", mvp)?.id).toBe("home.overview");
    expect(NORTH.id).toBeTruthy();
  });
});
// Tests route access and area landings against meFixtures: A8 for a capability, A9 for a flag or non-member, C1 AC5.
