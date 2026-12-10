import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import {
  renderInvitations,
  setInviteControls,
  testAccess,
  testWords,
} from "../mocks/invitations-test-kit";
import { InvitationsScreen } from "./invitations-screen";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/setup/invitations",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const screenUnderTest = (
  <InvitationsScreen words={testWords} access={testAccess} />
);
const table = () =>
  screen.findByRole("table", { name: "Invitations for North region" }, WAIT);

describe("B6 · Invite your team", () => {
  beforeEach(() => setInviteControls());

  it("B6 lists this workspace's invitations with their state", async () => {
    renderInvitations(screenUnderTest);
    const rows = within(await table()).getAllByRole("row");
    expect(rows).toHaveLength(4);
    expect(rows[1]).toHaveTextContent("sara.nasser@example.com");
    expect(rows[1]).toHaveTextContent("Expires 25 Nov 2026");
    expect(rows[3]).toHaveTextContent("Joined 18 Nov 2026 · 11:20");
    expect(screen.getByText("Times in Asia/Riyadh (UTC+03:00).")).toBeVisible();
    expect(
      screen.getByText(
        "People you invite join North region with the role you choose.",
      ),
    ).toBeVisible();
  });

  it("B6 shows a pill for every invitation state", async () => {
    setInviteControls({ variants: { admin: "allStates" } });
    renderInvitations(screenUnderTest);
    const frame = within(await table());
    for (const label of ["Waiting to join", "Joined", "Expired", "Withdrawn"]) {
      expect(frame.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(frame.getByText("Withdrawn 18 Nov 2026")).toBeVisible();
  });

  it("B6 shows the empty state with Invite people", async () => {
    setInviteControls({ scenario: "empty" });
    renderInvitations(screenUnderTest);
    expect(
      await screen.findByText("No one invited yet", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Invite the engineers, reviewers and managers who will use North region.",
      ),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Invite people" }),
    ).toHaveLength(2);
  });

  it("B6 shows the error state and retries", async () => {
    setInviteControls({ scenario: "error" });
    renderInvitations(screenUnderTest);
    expect(
      await screen.findByText("Couldn't load the invitations", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("The server ran into a problem. Nothing was lost."),
    ).toBeVisible();
    setMockControls({ scenario: "default" });
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await table()).toBeVisible();
  });

  it("B6 loads the next page of invitations", async () => {
    setInviteControls({ variants: { admin: "long" } });
    renderInvitations(screenUnderTest);
    const frame = await table();
    expect(within(frame).getAllByRole("row")).toHaveLength(51);
    const [more] = screen.getAllByRole("button", { name: "Show more" });
    await userEvent.click(more!);
    await vi.waitFor(
      () => expect(within(frame).getAllByRole("row")).toHaveLength(61),
      WAIT,
    );
    expect(screen.getByText("10 more invitations loaded")).toBeInTheDocument();
    expect(document.body).not.toHaveFocus();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("B6 withholds Back to setup with its reason", async () => {
    setInviteControls({ rolePreset: "org_admin_no_membership" });
    renderInvitations(screenUnderTest);
    await table();
    const back = screen.getByRole("button", { name: "Back to setup" });
    expect(back).toHaveAttribute("aria-disabled", "true");
    expect(back).toHaveAccessibleDescription(
      "Back to setup needs the Workspace admin role.",
    );
  });
});
// B6's unit tests: the list and its states, every pill, the empty and error states, the next page and the withheld Back to setup.
