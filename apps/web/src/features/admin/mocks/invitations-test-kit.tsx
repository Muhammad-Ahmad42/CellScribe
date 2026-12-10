import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { invitationWords } from "../lib/invitation-words";
import { resetMockInvitations } from "./invitations-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const json = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", `${name}.json`), "utf8"),
  );

export const testWords = invitationWords({
  invitations: json("invitations"),
  states: json("states"),
});
export const testAccess = testAccessWords();

export function setInviteControls(next: Partial<MockControls> = {}) {
  resetMockInvitations();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: NORTH.id,
    rolePreset: "org_admin",
    release: "mvp",
    ...next,
  });
}

export const meFor = (preset = "org_admin"): Me =>
  buildMe({ preset, workspaceId: NORTH.id, release: "mvp" });

export function renderInvitations(ui: ReactElement, me: Me = meFor()) {
  const fake = fakeSession(me);
  return render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <ToastProvider>
        <StoreRegistryProvider scope={NORTH.id}>
          <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
            {ui}
          </SessionScopeProvider>
        </StoreRegistryProvider>
        <Toaster label="Message" regionLabel="Messages" />
      </ToastProvider>
    </SessionProvider>,
  );
}
// Test kit for B6 and O12: the real words, the mock controls at the reference morning, and a workspace page's providers.
