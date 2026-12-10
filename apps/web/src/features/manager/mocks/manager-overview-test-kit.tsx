import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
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

import { ManagerOverviewPage } from "../components/manager-overview-page";
import { managerOverviewWords } from "../lib/manager-overview-words";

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

const file = join(process.cwd(), "messages", "en", "manager", "overview.json");

export const testOverviewWords = managerOverviewWords({
  overview: JSON.parse(readFileSync(file, "utf8")),
});

type Opening = {
  preset?: string;
  scenario?: MockControls["scenario"];
  variant?: string;
  search?: string;
};

export function openOverview(opening: Opening = {}) {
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
  const fake = fakeSession(me);
  return render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <StoreRegistryProvider scope={WS}>
        <SessionScopeProvider scope={{ workspaceId: WS }}>
          <EventsProvider workspaceId={WS}>
            <NuqsTestingAdapter hasMemory searchParams={opening.search ?? ""}>
              <ManagerOverviewPage
                workspaceId={WS}
                words={testOverviewWords}
                access={testAccessWords()}
                topIssues={<section aria-label="Top issues stand-in" />}
                waiting={<section aria-label="Waiting stand-in" />}
              />
            </NuqsTestingAdapter>
          </EventsProvider>
        </SessionScopeProvider>
      </StoreRegistryProvider>
    </SessionProvider>,
  );
}
// Test kit for H1: the real words, the mock controls at the reference morning, and the page inside a workspace's providers.
