import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { AppShell } from "@/components/layout/app-shell";
import {
  renderInSession,
  testFrameWords,
} from "@/components/layout/frame/frame-test-kit";
import { RouteGate } from "@/components/layout/route-gate";
import { RememberWorkspace } from "@/lib/frame";
import { LAST_WORKSPACE_COOKIE } from "@/lib/navigation";
import { EventsProvider, type LiveEventSource } from "@/lib/realtime";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { testNotificationsWords } from "../mocks/account-test-kit";
import { notificationListService, notificationsService } from "../services";
import { NotificationsSlot } from "./notifications-slot";
import { UnreadFrameCount } from "./unread-frame-count";

const STRANGER = "019a6f2f-0000-7000-8000-00000000beef";
const route = vi.hoisted(() => ({ workspaceId: "" }));

vi.mock("next/navigation", () => ({
  usePathname: () => `/w/${route.workspaceId}/approvals`,
  useParams: () => ({ workspaceId: route.workspaceId }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const BELL = (
  <NotificationsSlot words={testNotificationsWords} failed="menu failed" />
);

function workspaceLayout(workspaceId: string) {
  route.workspaceId = workspaceId;
  const source = {
    open: vi.fn<LiveEventSource["open"]>(() => () => undefined),
  };
  const requests = {
    stream: source.open,
    count: vi.spyOn(notificationsService, "getUnreadCount"),
    list: vi.spyOn(notificationListService, "list"),
  };
  renderInSession(
    <EventsProvider workspaceId={workspaceId} source={source}>
      <RememberWorkspace />
      <AppShell
        words={testFrameWords()}
        slots={{ notifications: BELL }}
        counts={<UnreadFrameCount />}
      >
        <RouteGate
          id="approvals.queue"
          page="Approvals"
          words={testAccessWords()}
        >
          <p>{"The approvals page"}</p>
        </RouteGate>
      </AppShell>
    </EventsProvider>,
    {
      service: fakeSession(meFixtures.managerV1).service,
      scope: { workspaceId },
    },
  );
  return requests;
}

afterEach(() => {
  document.cookie = `${LAST_WORKSPACE_COOKIE}=; Path=/; Max-Age=0`;
});

describe("C1 another workspace's address (06 §3.3, A9)", () => {
  it("C1 shows A9 and asks for no stream, count or notification", async () => {
    const requests = workspaceLayout(STRANGER);
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Notifications" }),
    );
    await screen.findByRole("menu", { name: "Notifications" });
    expect(requests.stream).not.toHaveBeenCalled();
    expect(requests.count).not.toHaveBeenCalled();
    expect(requests.list).not.toHaveBeenCalled();
    expect(document.cookie).not.toContain(STRANGER);
  });

  it("C1 opens the stream and asks for the count in a membership", async () => {
    const requests = workspaceLayout(NORTH.id);
    expect(await screen.findByText("The approvals page")).toBeVisible();
    await screen.findByRole("button", { name: "Notifications, 2 unread" });
    expect(requests.stream).toHaveBeenCalledOnce();
    expect(requests.stream.mock.calls[0]?.[0]).toBe(NORTH.id);
    expect(requests.count).toHaveBeenCalledWith(NORTH.id);
  });
});
// Proves the workspace layout on a non-member's address: A9, and no stream, count or notification request; a membership gets all three.
