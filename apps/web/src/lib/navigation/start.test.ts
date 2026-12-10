import { describe, expect, it } from "vitest";

import { meFixtures } from "@/lib/session/mocks/me.fixtures";

import { NORTH, ORGANISATION, SOUTH, withoutAdmin } from "./mocks/nav-test-kit";
import { isSafePath } from "./safe-path";
import {
  LAST_WORKSPACE_COOKIE,
  lastWorkspaceCookie,
  lastWorkspaceFrom,
  pickWorkspace,
  startHrefOf,
  startTarget,
} from "./start";

const me = meFixtures.twoWorkspaces;

describe("the start page at / (06 §3.3, A9 AC7 and AC8)", () => {
  it("opens the last workspace's start route when it is still a membership", () => {
    expect(startTarget(me, SOUTH.id)).toEqual({
      kind: "open",
      href: `/w/${SOUTH.id}`,
    });
  });

  it("falls back to the first membership", () => {
    expect(startTarget(me, null)).toEqual({
      kind: "open",
      href: `/w/${NORTH.id}`,
    });
    expect(startTarget(me, "ws-gone")).toEqual({
      kind: "open",
      href: `/w/${NORTH.id}`,
    });
  });

  it("never follows a start route that leaves the app", () => {
    const odd = {
      ...me,
      workspaces: me.workspaces.map((each) => ({
        ...each,
        start_route: "//elsewhere.example",
      })),
    };
    expect(startTarget(odd, null)).toEqual({
      kind: "open",
      href: `/w/${NORTH.id}`,
    });
  });

  it("opens B1 for an organisation admin with no membership, and A8 for anyone else", () => {
    const admin = meFixtures.orgAdminNoMembership;
    expect(startTarget(admin, null)).toEqual({
      kind: "open",
      href: `/org/${ORGANISATION.id}/setup`,
    });
    expect(startTarget(withoutAdmin(admin), null)).toEqual({
      kind: "noMembership",
    });
  });
});

describe("the one workspace pick and start route", () => {
  it("takes the page's workspace, else the cookie's, else the first membership", () => {
    expect(pickWorkspace(me, SOUTH.id, NORTH.id)?.id).toBe(SOUTH.id);
    expect(pickWorkspace(me, "ws-stranger", SOUTH.id)?.id).toBe(SOUTH.id);
    expect(pickWorkspace(me, null, "ws-gone")?.id).toBe(NORTH.id);
    expect(pickWorkspace(null, NORTH.id, NORTH.id)).toBeNull();
  });

  it("keeps a same-origin start route and replaces anything else with Home", () => {
    const north = { id: NORTH.id, start_route: `/w/${NORTH.id}/reports` };
    expect(startHrefOf(north)).toBe(`/w/${NORTH.id}/reports`);
    for (const start_route of ["//evil.example", "/\\evil", "https://x.y"]) {
      expect(startHrefOf({ ...north, start_route })).toBe(`/w/${NORTH.id}`);
    }
    expect(isSafePath("/w/a b")).toBe(false);
  });
});

describe("the last-workspace cookie (06 §3.3)", () => {
  it("writes the ID only, for the whole site, for a year, SameSite=Lax", () => {
    expect(lastWorkspaceCookie("ws 1", "http:")).toBe(
      `${LAST_WORKSPACE_COOKIE}=ws%201; Path=/; Max-Age=31536000; SameSite=Lax`,
    );
  });

  it("adds Secure on https, and reads the page's own protocol by default", () => {
    expect(lastWorkspaceCookie("ws-1", "https:")).toMatch(/; Secure$/);
    expect(lastWorkspaceCookie("ws-1")).not.toContain("Secure");
  });

  it("reads it back among other cookies, and nothing when absent", () => {
    const cookie = `theme=dark; ${LAST_WORKSPACE_COOKIE}=ws%201; other=1`;
    expect(lastWorkspaceFrom(cookie)).toBe("ws 1");
    expect(lastWorkspaceFrom("theme=dark")).toBeNull();
    expect(lastWorkspaceFrom(`${LAST_WORKSPACE_COOKIE}=%E0%A4%A`)).toBeNull();
  });
});
// Tests where / leads, the one workspace pick, the safe start route, and the cookie's form on http and https.
