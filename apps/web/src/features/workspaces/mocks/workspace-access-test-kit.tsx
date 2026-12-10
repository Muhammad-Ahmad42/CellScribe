import { render } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { WorkspaceAccessPage } from "../components/workspace-access-page";
import { workspaceAccessWords } from "../lib/workspace-access-words";
import { resetMockMemberships } from "./memberships-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const file = join(
  process.cwd(),
  "messages",
  "en",
  "settings",
  "workspace-access.json",
);

export const accessTestWords = workspaceAccessWords({
  settings: { "workspace-access": JSON.parse(readFileSync(file, "utf8")) },
});
export const accessTestAccess = testAccessWords();
export const ORG = ORGANISATION.id;

export function setAccessControls(next: Partial<MockControls> = {}) {
  resetMockMemberships();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: NORTH.id,
    rolePreset: "org_admin",
    release: "mvp",
    ...next,
  });
}

export const accessMe = (preset = "org_admin"): Me =>
  buildMe({ preset, workspaceId: NORTH.id, release: "mvp" });

type Opening = { search?: string; me?: Me };

export function renderAccess({ search = "", me = accessMe() }: Opening = {}) {
  const fake = fakeSession(me);
  const view = render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <ToastProvider>
        <NuqsTestingAdapter hasMemory searchParams={search}>
          <StoreRegistryProvider scope={`organisation:${ORG}`}>
            <SessionScopeProvider scope={{ organisationId: ORG }}>
              <WorkspaceAccessPage
                organisationId={ORG}
                words={accessTestWords}
                access={accessTestAccess}
              />
            </SessionScopeProvider>
          </StoreRegistryProvider>
        </NuqsTestingAdapter>
        <Toaster label="Message" regionLabel="Messages" />
      </ToastProvider>
    </SessionProvider>,
  );
  return { ...view, session: fake };
}
// Test kit for I2: the real words, the mock controls at the reference morning as an organisation admin, and the page's providers.
