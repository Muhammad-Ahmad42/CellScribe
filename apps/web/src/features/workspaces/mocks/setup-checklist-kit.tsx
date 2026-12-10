import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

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
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { resetMockCreated } from "@/lib/session/mocks/mock-created";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { SetupChecklist } from "../components/setup-checklist";
import { SetupCompleteSummary } from "../components/setup-complete-summary";
import { setupChecklistWords } from "../lib/setup-checklist-words";
import { resetMockSetup } from "./setup-mock-steps";

Element.prototype.hasPointerCapture ??= () => false;

const file = join(process.cwd(), "messages", "en", "setup-checklist.json");

export const setupPageWords = setupChecklistWords(
  JSON.parse(readFileSync(file, "utf8")),
);

const shared = {
  workspaceId: NORTH.id,
  words: setupPageWords,
  access: testAccessWords(),
};

export const checklistPage = (
  <SetupChecklist {...shared} page="Setup checklist" />
);
export const completePage = (
  <SetupCompleteSummary {...shared} page="Setup complete" />
);

export function setSetupPage(next: Partial<MockControls> = {}) {
  resetMockSetup();
  resetMockCreated();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "org_admin",
    release: "mvp",
    workspaceId: NORTH.id,
    ...next,
  });
}

export const withSetup = (
  workspaces: string,
  next: Partial<MockControls> = {},
) => setSetupPage({ ...next, variants: { workspaces } });

function signedIn(): Me {
  const { rolePreset: preset, release } = getMockControls();
  return buildMe({ preset, workspaceId: NORTH.id, release });
}

interface RenderOptions {
  search?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
}

export function renderSetupPage(ui: ReactElement, options: RenderOptions = {}) {
  const fake = fakeSession(signedIn());
  const user = userEvent.setup();
  const view = render(
    <NuqsTestingAdapter
      hasMemory
      searchParams={options.search ?? ""}
      onUrlUpdate={options.onUrlUpdate}
    >
      <SessionProvider service={fake.service}>
        <ToastProvider>
          <StoreRegistryProvider scope={NORTH.id}>
            <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
              <EventsProvider workspaceId={NORTH.id}>{ui}</EventsProvider>
            </SessionScopeProvider>
          </StoreRegistryProvider>
          <Toaster label="Message" regionLabel="Messages" />
        </ToastProvider>
      </SessionProvider>
    </NuqsTestingAdapter>,
  );
  return { user, fake, ...view };
}

export const stepCard = async (title: string) =>
  within(await screen.findByRole("article", { name: title }));

export const runningCard = async (label: string) =>
  within(await screen.findByRole("region", { name: label }));
// Test kit for B5 and B7: their real words, the mock controls as the setup admin at the reference morning, and the page's providers.
