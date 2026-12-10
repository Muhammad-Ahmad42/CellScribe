import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { sessionFixtures } from "@/lib/session/mocks/session.fixtures";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { Gate } from "./gate";
import { useAllowed } from "./use-allowed";

function inNorth(children: ReactNode, me = meFixtures.twoWorkspaces) {
  const { service } = fakeSession(me);
  return render(
    <SessionProvider
      service={service}
      initial={{ ...sessionFixtures.ready, me }}
      clock={{
        now: () => sessionFixtures.ready.now ?? 0,
        setTimeout: () => null,
        clearTimeout: () => undefined,
      }}
    >
      <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
        {children}
      </SessionScopeProvider>
    </SessionProvider>,
  );
}

describe("Gate (06 §8)", () => {
  it("shows its part when the capability and the flag allow it", () => {
    inNorth(
      <Gate capability="approvals.read" flag="web_workspace">
        <p>Approvals</p>
      </Gate>,
    );
    expect(screen.getByText("Approvals")).toBeInTheDocument();
  });

  it("shows nothing when a capability is missing", () => {
    inNorth(
      <Gate capability="settings.manage">
        <p>Settings</p>
      </Gate>,
    );
    expect(screen.queryByText("Settings")).toBeNull();
  });

  it("shows the fallback when the flag is off", () => {
    inNorth(
      <Gate flag="web_workspace" fallback={<p>Not in this release</p>}>
        <p>Network health</p>
      </Gate>,
      meFixtures.mvpRelease,
    );
    expect(screen.queryByText("Network health")).toBeNull();
    expect(screen.getByText("Not in this release")).toBeInTheDocument();
  });

  it("allows any of a list", () => {
    inNorth(
      <Gate capability={{ anyOf: ["settings.manage", "loads.read"] }}>
        <p>Home</p>
      </Gate>,
    );
    expect(screen.getByText("Home")).toBeInTheDocument();
  });
});

describe("useAllowed (06 §8, F3)", () => {
  it("follows the item's allowed_actions and allows nothing without them", () => {
    const actions = ["approvals.decide.reply"] as const;
    expect(useAllowed(actions, "approvals.decide.reply")).toBe(true);
    expect(useAllowed<string>(actions, "approvals.decide.report")).toBe(false);
    expect(useAllowed(null, "approvals.decide.reply")).toBe(false);
    expect(useAllowed(undefined, "approvals.decide.reply")).toBe(false);
  });
});
// Unit tests of Gate and useAllowed: a part shown or hidden by capability and flag, a fallback, any of a list, allowed_actions.
