import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { startClockAt } from "@/lib/clock/clock";
import { dropAllDrafts } from "@/lib/drafts";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { EventsProvider } from "@/lib/realtime";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { ServiceHealthPage } from "../components/service-health-page";
import { serviceHealthWords } from "../lib/service-health-words";
import { resetMockSupportGrants } from "./support-grants-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => undefined;
Element.prototype.releasePointerCapture ??= () => undefined;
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
  "service-health.json",
);

export const testServiceHealthWords = serviceHealthWords({
  settings: { "service-health": JSON.parse(readFileSync(file, "utf8")) },
});

export function setHealthControls(variant: string | null = null) {
  resetMockSupportGrants();
  dropAllDrafts();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: NORTH.id,
    rolePreset: "workspace_admin",
    release: "mvp",
    variants: variant ? { admin: variant } : {},
  });
}

export function setHealthScenario(next: Partial<MockControls>) {
  setMockControls(next);
}

export function renderHealth(preset = "workspace_admin") {
  const me = buildMe({ preset, workspaceId: NORTH.id, release: "mvp" });
  const fake = fakeSession(me);
  return render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <ToastProvider>
        <StoreRegistryProvider scope={NORTH.id}>
          <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
            <EventsProvider workspaceId={NORTH.id}>
              <ServiceHealthPage
                workspaceId={NORTH.id}
                words={testServiceHealthWords}
                access={testAccessWords()}
              />
            </EventsProvider>
          </SessionScopeProvider>
        </StoreRegistryProvider>
        <Toaster label="Message" regionLabel="Messages" />
      </ToastProvider>
    </SessionProvider>,
  );
}
// Test kit for J21: the real words, the mock controls at the reference morning, and the page inside a workspace's providers.
