import { render } from "@testing-library/react";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  getMockControls,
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

import { QuarantinePage } from "../components/quarantine-page";
import { quarantineWords } from "../lib/quarantine-words";
import { resetMockQuarantine } from "./quarantine-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => undefined;

const json = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", `${name}.json`), "utf8"),
  );

export const testQuarantineWords = quarantineWords({
  "email-agent": json("email-agent"),
});

export function setQuarantineControls(next: Partial<MockControls> = {}) {
  resetMockQuarantine();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: NORTH.id,
    rolePreset: "workspace_admin",
    ...next,
  });
}

export interface RenderQuarantine {
  search?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
}

export function renderQuarantine(options: RenderQuarantine = {}) {
  const { search, onUrlUpdate } = options;
  const controls = getMockControls();
  const me = buildMe({
    preset: controls.rolePreset,
    workspaceId: NORTH.id,
    release: controls.release,
  });
  const fake = fakeSession(me);
  return render(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search ?? ""}
      onUrlUpdate={onUrlUpdate}
    >
      <SessionProvider service={fake.service}>
        <ToastProvider>
          <StoreRegistryProvider scope={NORTH.id}>
            <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
              <EventsProvider workspaceId={NORTH.id}>
                <QuarantinePage
                  workspaceId={NORTH.id}
                  words={testQuarantineWords}
                  access={testAccessWords()}
                />
              </EventsProvider>
            </SessionScopeProvider>
          </StoreRegistryProvider>
          <Toaster label="Message" regionLabel="Messages" />
        </ToastProvider>
      </SessionProvider>
    </NuqsTestingAdapter>,
  );
}
// Test kit for F7: the real words, the controls at the reference morning as a workspace admin, and the page in its providers.
