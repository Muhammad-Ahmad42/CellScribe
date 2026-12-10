import { readFileSync } from "node:fs";
import { join } from "node:path";

import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import type { Release } from "@/config/flags";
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
import { Toaster } from "@/components/feedback/toaster";

import { ChangeDetailPage } from "../components/change-detail-page";
import { verificationWords } from "../lib/verification-words";
import { CHANGE_IDS } from "./change-detail.fixtures";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => undefined;
Element.prototype.releasePointerCapture ??= () => undefined;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

export const WAIT = { timeout: 6000 };
export const WS = NORTH.id;
export { CHANGE_IDS };

const file = join(
  process.cwd(),
  "messages",
  "en",
  "changes",
  "change-verification.json",
);

export const testWords = verificationWords({
  changes: { "change-verification": JSON.parse(readFileSync(file, "utf8")) },
});

type Opening = {
  search?: string;
  changeId?: string;
  preset?: string;
  release?: Release;
  variant?: string;
  controls?: Partial<MockControls>;
  withoutField?: boolean;
  onUrlUpdate?: OnUrlUpdateFunction;
};

function meOf(opening: Opening) {
  const { preset = "engineer", release = "v1", variant } = opening;
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: WS,
    rolePreset: preset,
    release,
    variants: variant ? { changes: variant } : {},
    ...opening.controls,
  });
  const base = buildMe({ preset, workspaceId: WS, release });
  if (!opening.withoutField) return base;
  return {
    ...base,
    workspaces: base.workspaces.map((each) => ({
      ...each,
      flags: { ...each.flags, field: false },
    })),
  };
}

export function openChange(opening: Opening = {}) {
  const me = meOf(opening);
  const fake = fakeSession(me);
  render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <ToastProvider>
        <StoreRegistryProvider scope={WS}>
          <SessionScopeProvider scope={{ workspaceId: WS }}>
            <EventsProvider workspaceId={WS}>
              <NuqsTestingAdapter
                hasMemory
                searchParams={opening.search ?? ""}
                onUrlUpdate={opening.onUrlUpdate}
              >
                <ChangeDetailPage
                  workspaceId={WS}
                  changeId={opening.changeId ?? CHANGE_IDS.passed}
                  page="Change verification"
                  words={testWords}
                  access={testAccessWords()}
                />
                <Toaster label="Notifications" regionLabel="Notifications" />
              </NuqsTestingAdapter>
            </EventsProvider>
          </SessionScopeProvider>
        </StoreRegistryProvider>
      </ToastProvider>
    </SessionProvider>,
  );
  return { user: userEvent.setup() };
}
// Test kit for D10: its words from the message file, the mock controls, and the page in a workspace's providers with an address.
