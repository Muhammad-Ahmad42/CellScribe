import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import {
  type Me,
  type SessionScope,
  SessionProvider,
  SessionScopeProvider,
} from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { useCountWanted } from "./use-count-wanted";

function wrapper(me: Me, scope: SessionScope) {
  const fake = fakeSession(me);
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SessionProvider service={fake.service}>
        <SessionScopeProvider scope={scope}>{children}</SessionScopeProvider>
      </SessionProvider>
    );
  };
}

const north = { workspaceId: NORTH.id };

describe("C1 counts the frame asks for (C1 §6)", () => {
  it("asks for both in a membership whose rail shows Approvals", async () => {
    const opts = { wrapper: wrapper(meFixtures.managerV1, north) };
    const approvals = renderHook(() => useCountWanted("approvals"), opts);
    const unread = renderHook(() => useCountWanted("unread"), opts);
    await waitFor(() => expect(approvals.result.current).toBe(true));
    expect(unread.result.current).toBe(true);
  });

  it("fetches no approvals count when its item is hidden", async () => {
    const fieldEngineer = buildMe({
      preset: "field_engineer",
      workspaceId: NORTH.id,
      release: "v1",
    });
    const opts = { wrapper: wrapper(fieldEngineer, north) };
    const unread = renderHook(() => useCountWanted("unread"), opts);
    await waitFor(() => expect(unread.result.current).toBe(true));
    const approvals = renderHook(() => useCountWanted("approvals"), opts);
    expect(approvals.result.current).toBe(false);
  });

  it("asks for nothing outside a workspace", async () => {
    const scope = { organisationId: ORGANISATION.id };
    const opts = { wrapper: wrapper(meFixtures.orgAdminNoMembership, scope) };
    const { result } = renderHook(() => useCountWanted("unread"), opts);
    await new Promise((done) => setTimeout(done, 0));
    expect(result.current).toBe(false);
  });
});
// Unit tests of which counts the frame fetches: both in a membership, none for a hidden item, none outside a workspace.
