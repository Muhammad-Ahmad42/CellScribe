import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Me } from "@/lib/session";
import { FrameCountsProvider, useFrameCount } from "@/lib/frame";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";

import { approvalsService } from "../services";
import { ApprovalsFrameCount } from "./approvals-frame-count";

const route = vi.hoisted(() => ({
  pathname: "/w/north/home",
  params: {} as Record<string, string>,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useParams: () => route.params,
}));

function Shown() {
  const view = useFrameCount("approvals");
  return <output>{view.kind === "some" ? view.count : view.kind}</output>;
}

function frame(me: Me = meFixtures.managerV1) {
  const fake = fakeSession(me);
  const Tree = ({ children }: { children?: ReactNode }) => (
    <SessionProvider service={fake.service}>
      <StoreRegistryProvider scope={NORTH.id}>
        <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
          <FrameCountsProvider>
            <ApprovalsFrameCount />
            <Shown />
            {children}
          </FrameCountsProvider>
        </SessionScopeProvider>
      </StoreRegistryProvider>
    </SessionProvider>
  );
  const result = render(<Tree />);
  return { again: () => result.rerender(<Tree />) };
}

beforeEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  route.pathname = "/w/north/home";
  route.params = {};
});
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("C1 approvals count in the frame (C1 §6, §8)", () => {
  it("fills the frame with the approvals waiting for the person", async () => {
    frame();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("3"),
    );
  });

  it("fetches a failed count again on the next page", async () => {
    setMockControls({ scenario: "error" });
    const read = vi.spyOn(approvalsService, "getWaitingCount");
    const { again } = frame();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("error"),
    );
    const before = read.mock.calls.length;
    again();
    expect(read).toHaveBeenCalledTimes(before);
    route.pathname = "/w/north/approvals";
    again();
    await waitFor(() => expect(read).toHaveBeenCalledTimes(before + 1));
  });

  it("fetches nothing when the rail shows no Approvals", async () => {
    const read = vi.spyOn(approvalsService, "getWaitingCount");
    frame(
      buildMe({
        preset: "field_engineer",
        workspaceId: NORTH.id,
        release: "v1",
      }),
    );
    await new Promise((done) => setTimeout(done, 20));
    expect(read).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("pending");
  });

  it("fetches nothing on another workspace's address, though the frame shows a membership", async () => {
    const read = vi.spyOn(approvalsService, "getWaitingCount");
    route.params = { workspaceId: "019a6f2f-0000-7000-8000-00000000beef" };
    frame();
    await new Promise((done) => setTimeout(done, 20));
    expect(read).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("pending");
  });
});
// Unit tests of the approvals frame count: it fills the frame, recovers, and fetches nothing when hidden or on another workspace.
