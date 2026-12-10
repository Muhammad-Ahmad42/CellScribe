import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FrameCountsProvider, useFrameCount } from "@/lib/frame";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import {
  type SessionScope,
  SessionProvider,
  SessionScopeProvider,
} from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";

import { notificationsService } from "../services";
import { UnreadFrameCount } from "./unread-frame-count";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/home",
  useParams: () => ({}),
}));

function Shown() {
  const view = useFrameCount("unread");
  return <output>{view.kind === "some" ? view.count : view.kind}</output>;
}

function frame(scope: SessionScope, me = meFixtures.managerV1) {
  const fake = fakeSession(me);
  return render(
    <SessionProvider service={fake.service}>
      <StoreRegistryProvider scope="test">
        <SessionScopeProvider scope={scope}>
          <FrameCountsProvider>
            <UnreadFrameCount />
            <Shown />
          </FrameCountsProvider>
        </SessionScopeProvider>
      </StoreRegistryProvider>
    </SessionProvider>,
  );
}

beforeEach(() => setMockControls(DEFAULT_CONTROLS));
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("C1 unread count in the frame (C1 §6, §8)", () => {
  it("fills the frame with the unread notifications", async () => {
    frame({ workspaceId: NORTH.id });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("2"),
    );
  });

  it("fetches nothing outside a workspace", async () => {
    const read = vi.spyOn(notificationsService, "getUnreadCount");
    frame({ organisationId: ORGANISATION.id }, meFixtures.orgAdminNoMembership);
    await new Promise((done) => setTimeout(done, 20));
    expect(read).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("pending");
  });
});
// Unit tests of the unread frame count: it fills the frame in a membership and fetches nothing outside a workspace.
