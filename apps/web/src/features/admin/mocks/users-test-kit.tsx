import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { UsersPage } from "../components/users-page";
import { usersWords } from "../lib/users-words";
import { resetMockInvitations } from "./invitations-mock-state";
import { resetMockUsers } from "./users-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const json = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", `${name}.json`), "utf8"),
  );

export const testUsersWords = usersWords({
  settings: { users: json("settings/users") },
  invitations: json("invitations"),
  states: json("states"),
});

export function setUsersControls(next: Partial<MockControls> = {}) {
  resetMockUsers();
  resetMockInvitations();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: NORTH.id,
    rolePreset: "org_admin",
    release: "mvp",
    ...next,
  });
}

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function renderUsers(opening: Opening = {}) {
  const me = buildMe({
    preset: "org_admin",
    workspaceId: NORTH.id,
    release: "mvp",
  });
  const fake = fakeSession(me);
  const scope = { organisationId: ORGANISATION.id };
  return render(
    <NuqsTestingAdapter
      hasMemory
      searchParams={opening.search ?? ""}
      onUrlUpdate={opening.onUrlUpdate}
    >
      <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
        <ToastProvider>
          <StoreRegistryProvider scope={`organisation:${ORGANISATION.id}`}>
            <SessionScopeProvider scope={scope}>
              <UsersPage words={testUsersWords} access={testAccessWords()} />
            </SessionScopeProvider>
          </StoreRegistryProvider>
          <Toaster label="Message" regionLabel="Messages" />
        </ToastProvider>
      </SessionProvider>
    </NuqsTestingAdapter>,
  );
}
// Test kit for J3: the real words, the mock controls at the reference morning, and the Users page in an organisation's providers.
