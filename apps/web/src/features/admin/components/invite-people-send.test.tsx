import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { problemFixtures } from "@/lib/mock";

import {
  dialog,
  emails,
  fillPerson,
  openInvite,
  renderDialog,
  send,
  WAIT,
} from "../mocks/invite-people-test-kit";
import { setInviteControls } from "../mocks/invitations-test-kit";
import { invitationsService } from "../services";

const SARA = { email: "sara.nasser@example.com", role: "Engineer" };

describe("O12 · Invite people, sending", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setInviteControls();
  });

  it("O12 sends the invitations once", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(invitationsService, "send");
    spy.mockRejectedValueOnce(structuredClone(problemFixtures.timeout));
    const { props } = await openInvite();
    await fillPerson(user, 0, {
      email: "hina.example@example.com",
      role: "Engineer",
    });
    await user.click(send());
    expect(
      await screen.findByText(
        "The request timed out. Try again; nobody gets the email twice.",
      ),
    ).toBeInTheDocument();
    await user.click(send());
    await vi.waitFor(() => expect(props.onSent).toHaveBeenCalledOnce(), WAIT);
    const keys = spy.mock.calls.map(([, , options]) => options.idempotencyKey);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    expect(await screen.findByText("Invitation sent")).toBeInTheDocument();
  });

  it("O12 shows the API's checks per row", async () => {
    const user = userEvent.setup();
    const { props } = await openInvite();
    await fillPerson(user, 0, SARA);
    await user.click(send());
    expect(
      await screen.findByText(
        "An invitation to North region is already waiting for this address. Resend it from Users.",
      ),
    ).toBeInTheDocument();
    expect(props.onSent).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(emails()[0]).toHaveFocus());
    expect(emails()[0]).toHaveValue(SARA.email);
    await user.clear(emails()[0] ?? dialog());
    await user.type(emails()[0] ?? dialog(), "bilal.ahmed@example.com");
    await user.click(send());
    expect(
      await screen.findByText(
        "This person already works in North region. Change their role in Workspace access.",
      ),
    ).toBeInTheDocument();
    expect(props.onSent).not.toHaveBeenCalled();
  });

  it("O12 keeps its draft until a send clears it", async () => {
    const user = userEvent.setup();
    const first = await openInvite();
    await user.type(emails()[0] ?? dialog(), "kept@example.com");
    first.unmount();
    cleanup();
    const second = await openInvite();
    expect(emails()[0]).toHaveValue("kept@example.com");
    await user.clear(emails()[0] ?? dialog());
    await fillPerson(user, 0, { email: "gone@example.com", role: "Viewer" });
    await user.click(send());
    await vi.waitFor(
      () => expect(second.props.onSent).toHaveBeenCalled(),
      WAIT,
    );
    second.unmount();
    cleanup();
    await openInvite();
    expect(emails()[0]).toHaveValue("");
  });
});

describe("O12 · Invite people, failures", () => {
  beforeEach(() => setInviteControls());

  it("O12 shows its failures: the options", async () => {
    setInviteControls({ scenario: "partial" });
    const user = userEvent.setup();
    await renderDialog();
    expect(
      await screen.findByText(
        "Couldn't load the workspaces and roles. The server ran into a problem. Nothing was lost.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(send()).toHaveAttribute("aria-disabled", "true");
    expect(
      within(dialog()).getByRole("button", { name: "Retry" }),
    ).toBeInTheDocument();
    await user.click(within(dialog()).getByRole("button", { name: "Retry" }));
  });

  it.each([
    [
      "sendError",
      "Couldn't send the invitations. Nothing was sent, and your list is kept. Try again.",
    ],
    ["sendRateLimited", "Too many requests. Try again in 30 seconds."],
    [
      "sendForbidden",
      "You don't have access to invite people. Your list is kept.",
    ],
  ])("O12 shows its failures: %s", async (variant, line) => {
    setInviteControls({ variants: { admin: variant } });
    const user = userEvent.setup();
    await openInvite();
    await fillPerson(user, 0, { email: "fail@example.com", role: "Viewer" });
    await user.click(send());
    expect(await screen.findByText(line, {}, WAIT)).toBeInTheDocument();
    expect(emails()[0]).toHaveValue("fail@example.com");
    if (variant !== "sendError") {
      expect(send()).toHaveAttribute("aria-disabled", "true");
    }
  });
});

// O12's unit tests of sending: one keyed request, the API's row checks, the kept draft, and the banners of each failure.
