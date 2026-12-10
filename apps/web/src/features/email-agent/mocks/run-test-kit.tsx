import { screen } from "@testing-library/react";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { rejectWords } from "@/components/overlays/reject-test-kit";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";

import { EmailRunPage } from "../components/email-run-page";
import { replyWords } from "../lib/reply-words";
import { runWords } from "../lib/run-words";
import { resetMockRuns } from "@/features/email-agent/services/agent-runs-service.mock";
import { resetMockEmails } from "@/features/email-agent/services/emails-service.mock";
import { resetMockReplies } from "./replies-mock-state";

export const DAILY = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
export const HELD = "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01";
export const SEND_FAILED = "019a8d2c-3a4b-7c5d-9e6f-7a8b9c0d1e01";
export const RIVERSIDE = "019a8d1e-3d4e-7f50-8b6c-7d8e9f0a1b23";

const messages = () => ({
  "email-agent": readMessages("email-agent"),
  states: readMessages("states"),
});

const names = {
  label: "Breadcrumb",
  emailAgent: "Email agent",
  emails: "Emails",
  approvals: "Approvals",
  document: "{page} · CellScribe",
};

export const testRunWords = () => runWords(messages(), names);

export const testReplyWords = () =>
  replyWords(messages(), {
    page: "Email run",
    label: "Breadcrumb",
    emailAgent: "Email agent",
    approvals: "Approvals",
    sentReplies: "Sent replies",
    complaints: "Complaints",
    document: "{page} · CellScribe",
  });

export function setRunControls(next: Partial<MockControls> = {}) {
  resetMockEmails();
  resetMockReplies();
  resetMockRuns();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({ ...DEFAULT_CONTROLS, ...next });
}

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function renderRun(emailId = DAILY, opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  return renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <EmailRunPage
        emailId={emailId}
        words={testRunWords()}
        replyWords={testReplyWords()}
        access={testAccessWords()}
        reject={rejectWords}
      />
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}

export function shownText(element: Element | null | undefined): string {
  const copy = element?.cloneNode(true);
  if (!(copy instanceof Element)) return "";
  for (const hidden of copy.querySelectorAll(".sr-only")) hidden.remove();
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

export const heading = (name: string | RegExp, level = 2) =>
  screen.findByRole("heading", { name, level }, { timeout: 4000 });
// Test kit for F3: the real words, the mock controls at the reference morning, and the page inside a workspace page's providers.
