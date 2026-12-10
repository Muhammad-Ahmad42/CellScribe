import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { appError } from "@/lib/errors";

import type { SessionScope } from "./access";
import { meFixtures } from "./mocks/me.fixtures";
import { NORTH, ORGANISATION, SOUTH } from "./mocks/mock-directory";
import {
  SESSION_REFERENCE_NOW,
  sessionFixtures,
} from "./mocks/session.fixtures";
import { fakeSession } from "./mocks/session-test-kit";
import {
  useCan,
  useFlag,
  useMe,
  useSessionActions,
  useSessionClock,
  useSessionStatus,
  useWorkspace,
} from "./session-hooks";
import { SessionProvider } from "./session-provider";
import { SessionScopeProvider } from "./session-scope-provider";
import type { SessionClock } from "./session-clock";
import type { SessionData } from "./session-types";

const referenceClock: SessionClock = {
  now: () => SESSION_REFERENCE_NOW,
  setTimeout: () => null,
  clearTimeout: () => undefined,
};

function wrapper(
  options: { me?: typeof meFixtures.twoWorkspaces; scope?: SessionScope } = {},
  initial?: Partial<SessionData>,
) {
  const fake = fakeSession(options.me);
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <SessionProvider
      service={fake.service}
      initial={initial}
      clock={initial ? referenceClock : undefined}
    >
      {options.scope ? (
        <SessionScopeProvider scope={options.scope}>
          {children}
        </SessionScopeProvider>
      ) : (
        children
      )}
    </SessionProvider>
  );
  return { fake, wrapper: Wrapper };
}

const north = { workspaceId: NORTH.id };

describe("the session hooks (06 §5, C1 §6)", () => {
  it("loads /v1/me on mount and gives it to useMe", async () => {
    const { wrapper: Wrapper } = wrapper();
    const { result } = renderHook(
      () => [useSessionStatus(), useMe()] as const,
      {
        wrapper: Wrapper,
      },
    );
    expect(result.current[0].status).toBe("loading");
    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(result.current[1]).toEqual(meFixtures.twoWorkspaces);
  });

  it("finds a workspace by ID, or nothing for a non-member", async () => {
    const { wrapper: Wrapper } = wrapper();
    const { result } = renderHook(
      () => [useWorkspace(SOUTH.id), useWorkspace("not-mine")] as const,
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current[0]?.role).toBe("Viewer"));
    expect(result.current[1]).toBeNull();
  });

  it("reads capabilities in the layout's scope, never by role", async () => {
    const { wrapper: Wrapper } = wrapper({ scope: north });
    const { result } = renderHook(
      () => ({
        decide: useCan("approvals.decide.reply"),
        decideSouth: useCan("approvals.decide.reply", {
          workspaceId: SOUTH.id,
        }),
        either: useCan({ anyOf: ["settings.manage", "reports.create"] }),
        invite: useCan("users.manage"),
      }),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current.decide).toBe(true));
    expect(result.current).toEqual({
      decide: true,
      decideSouth: false,
      either: true,
      invite: false,
    });
  });

  it("reads organisation capabilities through the workspace's organisation", async () => {
    const { wrapper: Wrapper } = wrapper({
      me: meFixtures.orgAdmin,
      scope: north,
    });
    const { result } = renderHook(
      () => [
        useCan("users.manage"),
        useCan("users.manage", { organisationId: ORGANISATION.id }),
        useCan("approvals.read", { organisationId: ORGANISATION.id }),
      ],
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current[0]).toBe(true));
    expect(result.current).toEqual([true, true, false]);
  });

  it("reads flags from the scope that owns them, and a missing flag is off", async () => {
    const { wrapper: Wrapper } = wrapper({ scope: north });
    const { result } = renderHook(
      () => [
        useFlag("web_workspace"),
        useFlag("single_sign_on"),
        useFlag("field_kit"),
      ],
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current[0]).toBe(true));
    expect(result.current).toEqual([true, true, false]);
  });

  it("allows nothing without a scope or before /v1/me arrives", () => {
    const { wrapper: Wrapper } = wrapper();
    const { result } = renderHook(() => useCan("approvals.read"), {
      wrapper: Wrapper,
    });
    expect(result.current).toBe(false);
  });

  it("shows the error state and retries into ready", async () => {
    const { fake, wrapper: Wrapper } = wrapper();
    fake.service.getMe.mockRejectedValueOnce(appError("unavailable"));
    const { result } = renderHook(
      () => ({ status: useSessionStatus(), actions: useSessionActions() }),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current.status.status).toBe("error"));
    await act(() => result.current.actions.retry());
    expect(result.current.status.status).toBe("ready");
  });

  it("reads the clock from a fixture: 2:00 left in the warning form", () => {
    const { fake, wrapper: Wrapper } = wrapper({}, sessionFixtures.endingSoon);
    const { result } = renderHook(
      () => ({ clock: useSessionClock(), status: useSessionStatus() }),
      { wrapper: Wrapper },
    );
    expect(result.current.clock).toEqual({
      secondsLeft: 120,
      form: "warning",
      endsBy: "idle",
    });
    expect(result.current.status.status).toBe("ready");
    expect(fake.service.getMe).not.toHaveBeenCalled();
  });

  it("reads the limit form from endingAtLimit", () => {
    const { wrapper: Wrapper } = wrapper({}, sessionFixtures.endingAtLimit);
    const { result } = renderHook(() => useSessionClock(), {
      wrapper: Wrapper,
    });
    expect(result.current.form).toBe("limit");
  });

  it("needs a SessionProvider above it", () => {
    expect(() => renderHook(() => useMe())).toThrow(/SessionProvider/);
  });
});
// Hook tests of the session: /v1/me on mount, workspaces, capabilities and flags by scope, error and retry, the clock forms.
