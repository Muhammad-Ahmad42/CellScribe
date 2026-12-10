import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";

import { Toaster } from "@/components/feedback/toaster";
import { messagesOf } from "@/components/overlays/message-test-kit";
import { renderOverlay } from "@/components/overlays/overlay-test-kit";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { EventsProvider } from "@/lib/realtime";
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { NotificationsMenu } from "../components/notifications-menu";
import { notificationsWords } from "../lib/notification-words";
import { resetMockNotifications } from "@/features/account/services/notification-list-service.mock";
import { userMenuWords } from "../lib/user-menu-words";

export const testNotificationsWords = notificationsWords(
  messagesOf("account"),
  messagesOf("common"),
  messagesOf("states"),
  messagesOf("shell"),
);

export const testUserMenuWords = userMenuWords(
  messagesOf("account"),
  messagesOf("states"),
);

type Scope = { workspaceId: string } | { organisationId: string } | null;

export interface AccountFrame {
  me?: Me;
  scope?: Scope;
}

export function renderInAccountFrame(
  ui: ReactElement,
  {
    me = meFixtures.twoWorkspaces,
    scope = { workspaceId: NORTH.id },
  }: AccountFrame = {},
) {
  const fake = fakeSession(me);
  const scoped = (children: ReactNode) =>
    scope ? (
      <SessionScopeProvider scope={scope}>{children}</SessionScopeProvider>
    ) : (
      children
    );
  renderOverlay(
    <SessionProvider service={fake.service}>
      <ToastProvider>
        <StoreRegistryProvider scope={NORTH.id}>
          <EventsProvider workspaceId={NORTH.id}>{scoped(ui)}</EventsProvider>
        </StoreRegistryProvider>
        <Toaster label="Message" regionLabel="Messages" />
      </ToastProvider>
    </SessionProvider>,
  );
  return fake;
}

export function renderNotifications(scope?: { organisationId: string }) {
  return renderInAccountFrame(
    <NotificationsMenu words={testNotificationsWords} />,
    { scope: scope ?? { workspaceId: NORTH.id } },
  );
}

export async function openNotifications(name = "Notifications, 2 unread") {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name }));
  const menu = await screen.findByRole("menu", { name: "Notifications" });
  return { user, menu };
}

export const itemNames = (menu: HTMLElement) =>
  within(menu)
    .getAllByRole("menuitem")
    .map((item) => item.getAttribute("aria-label") ?? item.textContent);

const stopNavigation = (event: MouseEvent) => event.preventDefault();

export function atReferenceMorning() {
  beforeAll(() => {
    startClockAt(Date.parse(clockFixtures.referenceMorning));
    document.addEventListener("click", stopNavigation);
  });
  afterAll(() => {
    startClockAt(null);
    document.removeEventListener("click", stopNavigation);
  });
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetMockNotifications();
  });
  afterEach(() => setMockControls(DEFAULT_CONTROLS));
}
// Test kit for O2 and O3: real words, a frame on a fake session, the reference morning, and O3 opened and read item by item.
