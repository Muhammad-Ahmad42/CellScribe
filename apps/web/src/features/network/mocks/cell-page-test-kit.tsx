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

import { CellPage } from "../components/cell-page";
import { cellPageWords } from "../lib/cell-page-words";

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

const file = join(process.cwd(), "messages", "en", "network", "cell-page.json");

export const testCellWords = cellPageWords({
  network: { "cell-page": JSON.parse(readFileSync(file, "utf8")) },
});

type Opening = {
  search?: string;
  cellId?: string;
  preset?: string;
  release?: Release;
  variant?: string;
  controls?: Partial<MockControls>;
  onUrlUpdate?: OnUrlUpdateFunction;
};

export function openCell(opening: Opening = {}) {
  const { preset = "engineer", release = "v1", variant } = opening;
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: WS,
    rolePreset: preset,
    release,
    variants: variant ? { network: variant } : {},
    ...opening.controls,
  });
  const me = buildMe({ preset, workspaceId: WS, release });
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
                <CellPage
                  workspaceId={WS}
                  cellId={opening.cellId ?? "4182"}
                  page="Cell page"
                  words={testCellWords}
                  access={testAccessWords()}
                />
              </NuqsTestingAdapter>
            </EventsProvider>
          </SessionScopeProvider>
        </StoreRegistryProvider>
      </ToastProvider>
    </SessionProvider>,
  );
  return { user: userEvent.setup() };
}
// Test kit for D5: its words from the message file, the mock controls, and the page in a workspace's providers with an address.
