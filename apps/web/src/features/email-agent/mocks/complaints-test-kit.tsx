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

import { ComplaintsPage } from "../components/complaints-page";
import { complaintWords } from "../lib/complaints-words";
import { complaintIds } from "./complaints-main";
import { resetMockComplaints } from "./complaints-mock-state";

Element.prototype.hasPointerCapture ??= () => false;

export { shownText } from "./reply-test-kit";
export const IDS = complaintIds;

const json = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", `${name}.json`), "utf8"),
  );

export const testComplaintWords = complaintWords(
  { "email-agent": json("email-agent"), states: json("states") },
  {
    page: "Complaints",
    label: "Breadcrumb",
    emailAgent: "Email agent",
    approvals: "Approvals",
    sentReplies: "Sent replies",
    complaints: "Complaints",
    document: "{page} · CellScribe",
  },
);

export function setComplaintControls(next: Partial<MockControls> = {}) {
  resetMockComplaints();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: NORTH.id,
    rolePreset: "care_agent",
    ...next,
  });
}

type RenderComplaints = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function renderComplaints(options: RenderComplaints = {}) {
  const { search = "", onUrlUpdate } = options;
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
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <SessionProvider service={fake.service}>
        <ToastProvider>
          <StoreRegistryProvider scope={NORTH.id}>
            <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
              <EventsProvider workspaceId={NORTH.id}>
                <ComplaintsPage
                  workspaceId={NORTH.id}
                  words={testComplaintWords}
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
// Test kit for F8: the real words, the reference morning for a care agent, and the page inside a workspace's providers.
