import { screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { renderOverlay } from "@/components/overlays/overlay-test-kit";
import { wordsOf } from "@/components/overlays/message-test-kit";
import { EventsProvider } from "@/lib/realtime";
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";

import { WorkspaceSwitcher } from "../components/workspace-switcher";
import { workspaceSwitcherWords } from "../lib/switcher-words";

export const switcherWords = workspaceSwitcherWords((key) =>
  wordsOf("workspaces")(key),
);

const base = meFixtures.twoWorkspaces;
const template = base.workspaces[0]!;

const named = (index: number, name: string) => ({
  ...template,
  id: `019a6f30-0000-7000-8000-${String(index).padStart(12, "0")}`,
  name,
  start_route: `/w/019a6f30-0000-7000-8000-${String(index).padStart(12, "0")}`,
});

export const meVariants = {
  two: base,
  one: { ...base, workspaces: base.workspaces.slice(0, 1) },
  many: {
    ...base,
    workspaces: [
      template,
      named(1, "Médina east"),
      ...Array.from({ length: 23 }, (_, index) =>
        named(index + 2, `Region ${String(index + 2).padStart(2, "0")}`),
      ),
    ],
  },
  adminNoMembership: meFixtures.orgAdminNoMembership,
  noMembership: {
    ...meFixtures.orgAdminNoMembership,
    organisations: meFixtures.orgAdminNoMembership.organisations.map(
      (each) => ({ ...each, is_admin: false, capabilities: [] }),
    ),
  },
} satisfies Record<string, Me>;

type Scope = { workspaceId: string } | { organisationId: string } | null;

export function renderSwitcher(
  me: Me,
  scope: Scope = { workspaceId: NORTH.id },
) {
  const fake = fakeSession(me);
  const scoped = (children: ReactNode) =>
    scope ? (
      <SessionScopeProvider scope={scope}>{children}</SessionScopeProvider>
    ) : (
      children
    );
  renderOverlay(
    <SessionProvider service={fake.service}>
      <StoreRegistryProvider scope={NORTH.id}>
        <EventsProvider workspaceId={NORTH.id}>
          {scoped(<WorkspaceSwitcher words={switcherWords} />)}
        </EventsProvider>
      </StoreRegistryProvider>
    </SessionProvider>,
  );
  return fake;
}

export async function triggers(name: string) {
  const all = await screen.findAllByRole("button", { name });
  const mark = all.find((each) => each.className.includes("tablet:hidden"));
  const button = all.find((each) => each !== mark);
  if (!mark || !button) throw new Error("Both O1 triggers should render.");
  return { button, mark };
}
// Test kit for O1: its real words, the /v1/me variants its states need, a frame on a fake session, and its two triggers.
