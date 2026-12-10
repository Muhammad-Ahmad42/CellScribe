import { screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { renderOverlay } from "@/components/overlays/overlay-test-kit";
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
import { ToastProvider } from "@/lib/toasts";

import { TeamWorkloadPage } from "../components/team-workload-page";
import { teamWorkloadWords } from "../lib/team-workload-words";
import { resetTeamWorkloadMemory } from "./team-workload-memory";

export const WAIT = { timeout: 8000 };
export const WS = NORTH.id;

export const card = (name: RegExp | string) =>
  screen.findByRole("article", { name }, WAIT);

export async function person(name: string) {
  const button = await screen.findByRole("button", { name }, WAIT);
  const row = button.closest("tr");
  if (!row) throw new Error(`No row for ${name}`);
  return { button, row };
}

export const names = () =>
  screen
    .getAllByRole("button", { expanded: false })
    .map((button) => button.textContent)
    .filter((text) => /^(Omer|Sara|Bilal|Muhammad|Not)/.test(text ?? ""));

const file = join(
  process.cwd(),
  "messages",
  "en",
  "manager",
  "team-workload.json",
);

export const testWorkloadWords = teamWorkloadWords({
  "team-workload": JSON.parse(readFileSync(file, "utf8")),
});

type Opening = {
  preset?: string;
  scenario?: MockControls["scenario"];
  variant?: string;
  search?: string;
};

export function openWorkload(opening: Opening = {}) {
  const { preset = "engineer", scenario = "default", variant } = opening;
  resetTeamWorkloadMemory();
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
  return renderOverlay(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <ToastProvider>
        <StoreRegistryProvider scope={WS}>
          <SessionScopeProvider scope={{ workspaceId: WS }}>
            <EventsProvider workspaceId={WS}>
              <NuqsTestingAdapter hasMemory searchParams={opening.search ?? ""}>
                <TeamWorkloadPage
                  workspaceId={WS}
                  words={testWorkloadWords}
                  access={testAccessWords()}
                />
              </NuqsTestingAdapter>
            </EventsProvider>
          </SessionScopeProvider>
        </StoreRegistryProvider>
        <Toaster label="Message" regionLabel="Messages" />
      </ToastProvider>
    </SessionProvider>,
  );
}
// Test kit for H2: the real words, the mock controls at the reference morning, and the page inside a workspace's providers.
