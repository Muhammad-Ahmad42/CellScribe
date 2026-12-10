import { render } from "@testing-library/react";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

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
import { EventsProvider } from "@/lib/realtime";
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { ApprovalsScreen } from "../components/approvals-screen";
import { approvalWords, homeApprovalWords } from "../lib/approval-words";
import { resetMockApprovals } from "./approvals-mock-state";

Element.prototype.hasPointerCapture ??= () => false;

const json = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", `${name}.json`), "utf8"),
  );

const messages = { approvals: json("approvals"), states: json("states") };

export const testWords = approvalWords(messages);
export const testHomeWords = homeApprovalWords(messages);
export const testAccess = testAccessWords();
export const testReject = rejectWords;

export const approvalsScreen = (
  <ApprovalsScreen words={testWords} access={testAccess} reject={testReject} />
);

export function setApprovalControls(next: Partial<MockControls> = {}) {
  resetMockApprovals();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({ ...DEFAULT_CONTROLS, workspaceId: NORTH.id, ...next });
}

export function meFor(controls: Partial<MockControls> = {}): Me {
  return buildMe({
    preset: controls.rolePreset ?? "manager",
    workspaceId: NORTH.id,
    release: controls.release ?? "v1",
    shape:
      controls.variants?.session === "designedShellChanges"
        ? "designedShellChanges"
        : undefined,
  });
}

export interface RenderOptions {
  me?: Me;
  search?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
}

export function renderApprovals(ui: ReactElement, options: RenderOptions = {}) {
  const fake = fakeSession(options.me ?? meFor());
  return render(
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
}
// Test kit for E7 and D1's card: the real words, the mock controls at the reference morning, and the providers a workspace page has.
