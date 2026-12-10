import { readFileSync } from "node:fs";
import { join } from "node:path";

import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { rejectWordsSchema } from "@/lib/approvals";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import type { Scenario } from "@/lib/mock/controls";
import { EventsProvider } from "@/lib/realtime";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { ChangeProposalPage } from "../components/change-proposal-page";
import { proposalWords } from "../lib/change-proposal-words";
import { resetMockProposals } from "./change-proposal-mock";
import { PROPOSAL_ID } from "./change-proposals.fixtures";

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

const read = (...path: string[]): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", ...path), "utf8"),
  );

const words = proposalWords({
  changes: { "change-proposal": read("changes", "change-proposal.json") },
});

type Opening = {
  preset?: string;
  variant?: string;
  scenario?: Scenario;
  search?: string;
  proposalId?: string;
};

export function openProposal(opening: Opening = {}) {
  const { preset = "reviewer", variant, scenario = "default" } = opening;
  resetMockProposals();
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: WS,
    rolePreset: preset,
    release: "v2",
    scenario,
    variants: variant ? { changes: variant } : {},
  });
  const me = buildMe({ preset, workspaceId: WS, release: "v2" });
  const fake = fakeSession(me);
  render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <ToastProvider>
        <StoreRegistryProvider scope={WS}>
          <SessionScopeProvider scope={{ workspaceId: WS }}>
            <EventsProvider workspaceId={WS}>
              <NuqsTestingAdapter searchParams={opening.search ?? ""}>
                <ChangeProposalPage
                  workspaceId={WS}
                  proposalId={opening.proposalId ?? PROPOSAL_ID}
                  page="Change proposal"
                  words={words}
                  reject={rejectWordsSchema.parse(read("reject.json"))}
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
// Test kit for D14: its words and O7's from the message files, the mock controls on V2, and the page in a workspace's providers.
