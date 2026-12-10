import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { messagesOf } from "@/components/overlays/message-test-kit";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { resetMockCreated } from "@/lib/session/mocks/mock-created";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { chooseWords, commonWords, welcomeWords } from "../lib/setup-words";
import { organisationWords } from "../lib/organisation-words";
import { workspaceFormWords } from "../lib/workspace-form-words";
import { resetMockOrganisation } from "./organisation-mock-state";
import { resetMockWorkspaces } from "./workspace-mock-state";

const read = messagesOf("setup");

export const setupWords = {
  common: commonWords(read),
  welcome: welcomeWords(read),
  organisation: organisationWords(read),
  workspace: workspaceFormWords(read),
  choose: chooseWords(read),
  access: testAccessWords(),
};

export const ORGANISATION_ID = ORGANISATION.id;
export const PAGE = "Setup page";

export const adminNoMembership = meFixtures.orgAdminNoMembership;
export const memberOnly = meFixtures.twoWorkspaces;

export function setSetupControls(next: Partial<MockControls> = {}) {
  resetMockOrganisation();
  resetMockWorkspaces();
  resetMockCreated();
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "org_admin_no_membership",
    ...next,
  });
}

export const withVariant = (variant: string): Partial<MockControls> => ({
  variants: { workspaces: variant },
});

type Prepare = (fake: ReturnType<typeof fakeSession>) => void;

export function renderSetup(
  ui: ReactNode,
  me: Me = adminNoMembership,
  prepare?: Prepare,
) {
  const fake = fakeSession(me);
  prepare?.(fake);
  const user = userEvent.setup();
  render(
    <SessionProvider service={fake.service}>
      <ToastProvider>
        <SessionScopeProvider scope={{ organisationId: ORGANISATION_ID }}>
          <StoreRegistryProvider scope={`organisation:${ORGANISATION_ID}`}>
            {ui}
          </StoreRegistryProvider>
        </SessionScopeProvider>
      </ToastProvider>
    </SessionProvider>,
  );
  return { fake, user };
}

export function renderBare(
  ui: ReactNode,
  me: Me = memberOnly,
  prepare?: Prepare,
) {
  const fake = fakeSession(me);
  prepare?.(fake);
  const user = userEvent.setup();
  render(
    <SessionProvider service={fake.service}>
      <ToastProvider>
        <StoreRegistryProvider scope="setup">{ui}</StoreRegistryProvider>
      </ToastProvider>
    </SessionProvider>,
  );
  return { fake, user };
}
// Test kit for B1 to B4: their real words, the mock controls and states reset, and the cards over a fake session and a registry.
