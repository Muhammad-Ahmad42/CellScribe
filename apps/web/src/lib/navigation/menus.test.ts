import { describe, expect, it } from "vitest";

import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { ROLE_PRESET_NAMES } from "@/lib/session/mocks/role-presets";

import { crumbHref, crumbsFor } from "./crumbs";
import {
  type AreaItem,
  bottomBarItems,
  railItems,
  settingsGroups,
  sheetItems,
} from "./menus";
import {
  inNorth,
  inOrganisation,
  PARAMS,
  preset,
  withoutAdmin,
} from "./mocks/nav-test-kit";

const areas = (items: readonly AreaItem[]) => items.map((item) => item.area);
const groups = (items: readonly AreaItem[]) =>
  items.map((item) => item.rail.group);
const ids = (access: ReturnType<typeof inNorth>) =>
  settingsGroups(access).map(({ group, entries }) => [
    group,
    entries.map((entry) => entry.id),
  ]);

describe("C1 rail, sheet and bottom bar (C1 §4.1, §10)", () => {
  it("C1 hides rail items whose flag is off: the MVP rail is Home · Analyses, Approvals, Email agent, Reports · Settings (AC4)", () => {
    const items = railItems(inNorth(meFixtures.mvpRelease));
    expect(areas(items)).toEqual([
      "home",
      "analyses",
      "approvals",
      "emailAgent",
      "reports",
      "settings",
    ]);
    expect(groups(items)).toEqual([
      "overview",
      "work",
      "work",
      "work",
      "work",
      "foot",
    ]);
    expect(items.find((item) => item.area === "approvals")?.rail.count).toBe(
      "approvals",
    );
  });

  it("shows the V1 rail in the Navigation board's order for a manager", () => {
    expect(areas(railItems(inNorth(meFixtures.managerV1)))).toEqual([
      "home",
      "worklist",
      "networkHealth",
      "analyses",
      "approvals",
      "emailAgent",
      "reports",
      "changes",
      "ask",
      "knowledgeBase",
      "fieldVisits",
      "managerPages",
      "settings",
    ]);
  });

  it("C1 hides rail items the role may not open, in the rail, sheet and bottom bar (AC3)", () => {
    const fieldEngineer = inNorth(preset("field_engineer"));
    for (const items of [
      railItems(fieldEngineer),
      sheetItems(fieldEngineer),
      sheetItems(fieldEngineer, "more"),
      bottomBarItems(fieldEngineer),
    ]) {
      expect(areas(items)).not.toContain("approvals");
      expect(areas(items)).not.toContain("home");
    }
    expect(areas(railItems(fieldEngineer))).toEqual([
      "networkHealth",
      "fieldVisits",
      "settings",
    ]);
  });

  it("C1 bottom bar keeps Home, Approvals and Reports, and More holds the rest with Settings last (AC13)", () => {
    const manager = inNorth(meFixtures.mvpRelease);
    expect(areas(bottomBarItems(manager))).toEqual([
      "home",
      "approvals",
      "reports",
    ]);
    expect(areas(sheetItems(manager, "more"))).toEqual([
      "analyses",
      "emailAgent",
      "settings",
    ]);
    expect(areas(sheetItems(manager))).toEqual(areas(railItems(manager)));
  });

  it("points each item at its area's first allowed page", () => {
    const careAgent = inNorth(meFixtures.careAgent);
    const target = (area: string) =>
      railItems(careAgent).find((item) => item.area === area)?.target.id;
    expect(target("emailAgent")).toBe("emailAgent.complaints");
    expect(target("settings")).toBe("account.profile");
  });
});

describe("C1 settings menu lists only the pages the person may open (AC25)", () => {
  it("drops pages whose capability or flag is missing, and empty groups", () => {
    expect(ids(inNorth(meFixtures.careAgent))).toEqual([
      ["organisation", ["organisation.roles"]],
      ["account", ["account.profile", "account.notifications"]],
    ]);
    const mvp = ids(inNorth(meFixtures.mvpRelease));
    expect(mvp.map(([group]) => group)).toEqual([
      "workspace",
      "organisation",
      "account",
    ]);
    expect(mvp[0]?.[1]).not.toContain("settings.sites");
    expect(mvp[0]?.[1]).not.toContain("settings.serviceHealth");
    expect(ids(inNorth(withoutAdmin(meFixtures.careAgent)))).toEqual([
      ["account", ["account.profile", "account.notifications"]],
    ]);
  });

  it("shows J4 in every member's settings menu, read only (06b J4, P76)", () => {
    const members = ROLE_PRESET_NAMES.filter(
      (name) => name !== "org_admin_no_membership",
    );
    for (const name of members) {
      const organisation = ids(inNorth(preset(name, "mvp"))).find(
        ([group]) => group === "organisation",
      );
      expect(organisation?.[1], name).toContain("organisation.roles");
    }
  });

  it("shows the organisation group, in its order, to an organisation admin", () => {
    const admin = ids(inOrganisation(meFixtures.orgAdminNoMembership));
    expect(admin[0]).toEqual([
      "organisation",
      [
        "onboarding.organisation",
        "organisation.workspaces",
        "organisation.memberships",
        "organisation.users",
        "organisation.roles",
        "organisation.singleSignOn",
        "organisation.plans",
        "organisation.licence",
      ],
    ]);
  });
});

describe("C1 breadcrumbs from the entry (06 §3.2)", () => {
  it("names F5's crumbs Email agent › Approvals, the first opening the area's first page", () => {
    const crumbs = crumbsFor("emailAgent.reply");
    expect(crumbs.map((crumb) => crumb.title)).toEqual([
      "titles.areas.emailAgent",
      "titles.areas.approvals",
    ]);
    const [area] = crumbs;
    const careAgent = inNorth(meFixtures.careAgent);
    expect(area && crumbHref(area, PARAMS, careAgent)).toBe(
      `/w/${PARAMS.workspaceId}/email-agent/complaints`,
    );
  });

  it("names D4's run crumb by its entry and leaves it unlinked without the run", () => {
    const [analyses, run] = crumbsFor("worklist.issue");
    expect(analyses?.title).toBe("titles.areas.analyses");
    expect(run?.title).toBe("nav.analyses.results");
    const manager = inNorth(meFixtures.managerV1);
    expect(run && crumbHref(run, PARAMS, manager)).toBeNull();
    expect(crumbsFor("approvals.queue")).toEqual([]);
  });
});
// Tests the frame's menus and crumbs against meFixtures: C1 AC3, AC4, AC5, AC13 and AC25, J4 for every member, F5's and D4's crumbs.
