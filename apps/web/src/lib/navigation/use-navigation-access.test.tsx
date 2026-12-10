import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import {
  SessionProvider,
  type SessionScope,
  SessionScopeProvider,
} from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { NORTH, ORGANISATION } from "./mocks/nav-test-kit";
import { useNavigationAccess } from "./use-navigation-access";

function wrapper(me = meFixtures.careAgent, scope?: SessionScope) {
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

describe("useNavigationAccess, shared by the frame and the guards", () => {
  it("reads the layout's scope once /v1/me has loaded", async () => {
    const { result } = renderHook(() => useNavigationAccess(), {
      wrapper: wrapper(meFixtures.careAgent, { workspaceId: NORTH.id }),
    });
    expect(result.current.can("complaints.read")).toBe(false);
    await waitFor(() => expect(result.current.member).toBe(true));
    expect(result.current.can("complaints.read")).toBe(true);
    expect(result.current.can("threads.read")).toBe(false);
    expect(result.current.flag("web_workspace")).toBe(true);
  });

  it("takes a scope given in place of the layout's", async () => {
    const { result } = renderHook(
      () => useNavigationAccess({ organisationId: ORGANISATION.id }),
      { wrapper: wrapper(meFixtures.orgAdminNoMembership) },
    );
    await waitFor(() => expect(result.current.member).toBe(true));
    expect(result.current.can("users.manage")).toBe(true);
    expect(result.current.can("reports.read")).toBe(false);
  });

  it("allows nothing scoped without a scope", async () => {
    const { result } = renderHook(() => useNavigationAccess(null), {
      wrapper: wrapper(meFixtures.managerV1),
    });
    await waitFor(() => expect(result.current.member).toBe(false));
    expect(result.current.can("reports.read")).toBe(false);
  });
});
// Tests the access hook over the session store: the layout's scope, a given scope, and no scope.
