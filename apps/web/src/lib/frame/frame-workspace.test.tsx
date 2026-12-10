import { render, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { LAST_WORKSPACE_COOKIE, lastWorkspaceCookie } from "@/lib/navigation";
import {
  type SessionScope,
  SessionProvider,
  SessionScopeProvider,
} from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION, SOUTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { frameWorkspaceOf, useFrameScope } from "./frame-workspace";
import { RememberWorkspace } from "./remember-workspace";

const me = meFixtures.twoWorkspaces;
const STRANGER = "019a6f2f-0000-7000-8000-000000000000";

function clearCookie() {
  document.cookie = `${LAST_WORKSPACE_COOKIE}=; Path=/; Max-Age=0`;
}

function inScope(scope: SessionScope | null) {
  const fake = fakeSession(me);
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SessionProvider service={fake.service}>
        {scope ? (
          <SessionScopeProvider scope={scope}>{children}</SessionScopeProvider>
        ) : (
          children
        )}
      </SessionProvider>
    );
  };
}

afterEach(clearCookie);

describe("C1 frame workspace (C1 §4.5, P53)", () => {
  it("is the page's workspace when it is a membership", () => {
    const found = frameWorkspaceOf(me, { workspaceId: SOUTH.id }, NORTH.id);
    expect(found?.id).toBe(SOUTH.id);
  });

  it("is the last workspace off a workspace, or for a workspace that is not a membership", () => {
    const page = { organisationId: ORGANISATION.id };
    expect(frameWorkspaceOf(me, page, SOUTH.id)?.id).toBe(SOUTH.id);
    expect(frameWorkspaceOf(me, { workspaceId: STRANGER }, SOUTH.id)?.id).toBe(
      SOUTH.id,
    );
  });

  it("falls back to the first membership, and to none without one", () => {
    expect(frameWorkspaceOf(me, null, STRANGER)?.id).toBe(NORTH.id);
    expect(
      frameWorkspaceOf(meFixtures.orgAdminNoMembership, null, null),
    ).toBeNull();
    expect(frameWorkspaceOf(null, null, NORTH.id)).toBeNull();
  });

  it("reads the cookie on account pages once /v1/me has loaded", async () => {
    document.cookie = lastWorkspaceCookie(SOUTH.id);
    const { result } = renderHook(() => useFrameScope(), {
      wrapper: inScope(null),
    });
    await waitFor(() =>
      expect(result.current).toEqual({ workspaceId: SOUTH.id }),
    );
  });
});

describe("C1 last-workspace cookie (06 §3.3)", () => {
  it("is written for a membership only", async () => {
    render(<RememberWorkspace />, {
      wrapper: inScope({ workspaceId: STRANGER }),
    });
    await new Promise((done) => setTimeout(done, 0));
    expect(document.cookie).not.toContain(STRANGER);
    render(<RememberWorkspace />, {
      wrapper: inScope({ workspaceId: SOUTH.id }),
    });
    await waitFor(() =>
      expect(document.cookie).toContain(`${LAST_WORKSPACE_COOKIE}=${SOUTH.id}`),
    );
  });
});
// Unit tests of the frame's workspace: the page's membership, the last one, the first one or none, and the cookie that remembers it.
