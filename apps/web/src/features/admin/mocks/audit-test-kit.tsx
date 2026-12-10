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
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { EventsProvider } from "@/lib/realtime";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { AuditLogPage } from "../components/audit-log-page";
import { auditWords } from "../lib/audit-words";
import { resetAuditMock } from "./audit-mock-state";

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
  "audit-log.json",
);

export const testAuditWords = auditWords({
  settings: { "audit-log": JSON.parse(readFileSync(file, "utf8")) },
});

type Controls = { variant?: string; scenario?: "default" | "empty" | "error" };

export function setAuditControls(
  controls: Controls = {},
  preset = "workspace_admin",
) {
  resetAuditMock();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    scenario: controls.scenario ?? "default",
    workspaceId: NORTH.id,
    rolePreset: preset,
    release: "mvp",
    variants: controls.variant ? { admin: controls.variant } : {},
  });
}

type Opening = {
  search?: string;
  preset?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
};

export function renderAudit(opening: Opening = {}) {
  const { search = "", preset = "workspace_admin", onUrlUpdate } = opening;
  const me = buildMe({ preset, workspaceId: NORTH.id, release: "mvp" });
  const fake = fakeSession(me);
  return render(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
        <ToastProvider>
          <StoreRegistryProvider scope={NORTH.id}>
            <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
              <EventsProvider workspaceId={NORTH.id}>
                <AuditLogPage
                  workspaceId={NORTH.id}
                  words={testAuditWords}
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
// Test kit for J14: the real words, the mock controls at the reference morning, and the page with an address in a workspace's providers.
