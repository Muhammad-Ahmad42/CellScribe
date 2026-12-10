import { describe, expect, it } from "vitest";

import { NORTH, ORGANISATION, SOUTH } from "./mocks/nav-test-kit";
import { targetHref } from "./target";

const north = { workspaceId: NORTH.id };

describe("O3 links only to pages it may open from the API's targets", () => {
  it("links a page of the current workspace with its listed query keys only", () => {
    const target = {
      nav_id: "settings.fileFormats",
      params: north,
      query: { source: "s-1", returnTo: "//evil.example", show: "all" },
    };
    expect(targetHref(target, NORTH.id)).toBe(
      `/w/${NORTH.id}/settings/file-formats?source=s-1&show=all`,
    );
  });

  it("links an account page from any workspace", () => {
    const target = {
      nav_id: "account.notifications",
      params: {},
      query: { workspace: NORTH.id, tab: "x" },
    };
    expect(targetHref(target, SOUTH.id)).toBe(
      `/account/notification-preferences?workspace=${NORTH.id}`,
    );
  });

  it("treats another workspace, no workspace, and an unknown page as gone", () => {
    const approvals = { nav_id: "approvals.queue", params: north };
    expect(targetHref(approvals, SOUTH.id)).toBeNull();
    expect(targetHref(approvals, null)).toBeNull();
    expect(targetHref({ nav_id: "nowhere", params: north }, NORTH.id)).toBe(
      null,
    );
  });

  it("treats sign-in, setup and organisation pages as gone", () => {
    const signIn = {
      nav_id: "auth.signIn",
      params: {},
      query: { returnTo: "//evil.example" },
    };
    expect(targetHref(signIn, NORTH.id)).toBeNull();
    const org = { organisationId: ORGANISATION.id };
    expect(
      targetHref({ nav_id: "onboarding.welcome", params: org }, NORTH.id),
    ).toBeNull();
    expect(
      targetHref({ nav_id: "organisation.roles", params: org }, NORTH.id),
    ).toBeNull();
  });

  it("encodes a param that would leave its segment", () => {
    const target = {
      nav_id: "worklist.issue",
      params: { ...north, issueId: "../../x" },
    };
    expect(targetHref(target, NORTH.id)).toBe(
      `/w/${NORTH.id}/issues/..%2F..%2Fx`,
    );
  });
});
// Tests the links O3 builds from the API's targets: the current workspace or the account only, listed query keys, and the rest gone.
