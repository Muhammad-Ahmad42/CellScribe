import { render } from "@testing-library/react";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { rejectWords } from "@/components/overlays/reject-test-kit";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  getMockControls,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { Toaster } from "@/components/feedback/toaster";
import { EventsProvider } from "@/lib/realtime";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { ReplyReviewScreen } from "../components/reply-review-screen";
import { replyWords } from "../lib/reply-words";
import { resetMockReplies } from "./replies-mock-state";
import { REGULATOR_REPLY_ID } from "./reply-regulator";

Element.prototype.hasPointerCapture ??= () => false;

const json = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", `${name}.json`), "utf8"),
  );

export const testReplyWords = replyWords(
  { "email-agent": json("email-agent"), states: json("states") },
  {
    page: "Reply review",
    label: "Breadcrumb",
    emailAgent: "Email agent",
    approvals: "Approvals",
    sentReplies: "Sent replies",
    complaints: "Complaints",
    document: "{page} · CellScribe",
  },
);

export function setReplyControls(next: Partial<MockControls> = {}) {
  resetMockReplies();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({ ...DEFAULT_CONTROLS, workspaceId: NORTH.id, ...next });
}

export interface RenderReply {
  replyId?: string;
  search?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
}

export function shownText(element: Element | null | undefined): string {
  const copy = element?.cloneNode(true);
  if (!(copy instanceof Element)) return "";
  for (const hidden of copy.querySelectorAll(".sr-only")) hidden.remove();
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

export const bannerText = () =>
  shownText(document.querySelector('[tabindex="-1"] > [role="status"]'));

export function renderReply(options: RenderReply = {}) {
  const { replyId = REGULATOR_REPLY_ID, search, onUrlUpdate } = options;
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
                {replyScreen(replyId)}
              </EventsProvider>
            </SessionScopeProvider>
          </StoreRegistryProvider>
          <Toaster label="Message" regionLabel="Messages" />
        </ToastProvider>
      </SessionProvider>
    </NuqsTestingAdapter>,
  );
}

export function replyScreen(replyId = REGULATOR_REPLY_ID) {
  return (
    <ReplyReviewScreen
      replyId={replyId}
      words={testReplyWords}
      access={testAccessWords()}
      reject={rejectWords}
    />
  );
}
// Test kit for F5: the real words, the mock controls at the reference morning, and the screen inside a workspace page's providers.
