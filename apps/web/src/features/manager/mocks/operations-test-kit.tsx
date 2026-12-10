import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import type { Capability } from "@/config/capabilities";
import { startClockAt } from "@/lib/clock/clock";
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
import { Toaster } from "@/components/feedback/toaster";
import { ToastProvider } from "@/lib/toasts";

import { OperationsPage } from "../components/operations-page";
import { operationsWords } from "../lib/operations-words";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => undefined;
Element.prototype.releasePointerCapture ??= () => undefined;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

export const WAIT = { timeout: 8000 };
export const WS = NORTH.id;

const file = join(
  process.cwd(),
  "messages",
  "en",
  "manager",
  "operations.json",
);

export const testOperationsWords = operationsWords({
  operations: JSON.parse(readFileSync(file, "utf8")),
});

type Opening = {
  preset?: string;
  scenario?: MockControls["scenario"];
  variant?: string;
  search?: string;
  without?: readonly Capability[];
};

function prepare(opening: Opening) {
  const { preset = "manager", scenario = "default", variant } = opening;
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: WS,
    rolePreset: preset,
    release: "v1",
    scenario,
    variants: variant ? { managerPages: variant } : {},
  });
  const me = buildMe({ preset, workspaceId: WS, release: "v1" });
  for (const workspace of me.workspaces) {
    workspace.capabilities = workspace.capabilities.filter(
      (each) => !opening.without?.includes(each),
    );
  }
  return me;
}

export function openOperations(opening: Opening = {}) {
  const me = prepare(opening);
  const fake = fakeSession(me);
  const urls: string[] = [];
  const rendered = render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <StoreRegistryProvider scope={WS}>
        <SessionScopeProvider scope={{ workspaceId: WS }}>
          <EventsProvider workspaceId={WS}>
            <ToastProvider>
              <NuqsTestingAdapter
                hasMemory
                searchParams={opening.search ?? ""}
                onUrlUpdate={({ queryString }) => urls.push(queryString)}
              >
                <OperationsPage
                  workspaceId={WS}
                  words={testOperationsWords}
                  access={testAccessWords()}
                />
              </NuqsTestingAdapter>
              <Toaster label="Notifications" regionLabel="Notifications" />
            </ToastProvider>
          </EventsProvider>
        </SessionScopeProvider>
      </StoreRegistryProvider>
    </SessionProvider>,
  );
  return { ...rendered, urls };
}
// Test kit for H3: the real words, the mock controls at the reference morning, and the page inside a workspace's providers with toasts.
