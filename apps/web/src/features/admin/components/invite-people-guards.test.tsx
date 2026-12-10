import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  addMockWorkspace,
  resetMockCreated,
} from "@/lib/session/mocks/mock-created";
import { deferred } from "@/lib/session/mocks/session-test-kit";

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

const HINA = { email: "hina.example@example.com", role: "Engineer" };

beforeEach(() => {
  resetMockCreated();
  setInviteControls();
});
afterEach(() => vi.restoreAllMocks());

describe("O12 · Invite people, guarded (code review 3.2)", () => {
  it("O12 stays open while it sends, so a failure is seen", async () => {
    const user = userEvent.setup();
    const waiting = deferred<never>();
    vi.spyOn(invitationsService, "send").mockReturnValue(waiting.promise);
    const { props } = await openInvite();
    await fillPerson(user, 0, HINA);
    await user.click(send());
    await user.click(within(dialog()).getByRole("button", { name: "Close" }));
    await user.keyboard("{Escape}");
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("O12 offers a workspace made in setup, and invites to it", async () => {
    const user = userEvent.setup();
    const { id } = addMockWorkspace(
      { name: "Northern network", time_zone: "Asia/Riyadh" },
      "north-reports@mail.cellscribe.example",
    );
    const { props } = await openInvite({ workspaceId: id });
    const own = screen.getByRole("checkbox", { name: "Northern network" });
    expect(own).toBeChecked();
    await fillPerson(user, 0, HINA);
    await user.click(send());
    await vi.waitFor(() => expect(props.onSent).toHaveBeenCalled(), WAIT);
    expect(vi.mocked(props.onSent).mock.calls[0]?.[0]).toMatchObject([
      { workspace_id: id },
    ]);
  });

  it("O12 counts no workspace its options do not list", async () => {
    await openInvite({ workspaceId: "019a6f50-0000-7000-8000-00000000dead" });
    await vi.waitFor(() =>
      expect(screen.getByText("1 person · 0 invitations")).toBeInTheDocument(),
    );
  });

  it("O12 keeps nothing of an address that was cleared again", async () => {
    const user = userEvent.setup();
    await openInvite();
    const input = emails()[0] ?? dialog();
    await user.type(input, "kept@example.com");
    await user.clear(input);
    cleanup();
    await openInvite();
    expect(emails()[0]).toHaveValue("");
  });

  it("O12 waits for its options before it can send", async () => {
    const waiting = deferred<never>();
    vi.spyOn(invitationsService, "getOptions").mockReturnValue(waiting.promise);
    await renderDialog();
    expect(send()).toHaveAttribute("aria-disabled", "true");
  });

  it("O12 loads its options again on Retry", async () => {
    setInviteControls({ scenario: "partial" });
    const user = userEvent.setup();
    await renderDialog();
    const retry = await screen.findByRole("button", { name: "Retry" }, WAIT);
    setInviteControls();
    await user.click(retry);
    expect(
      await screen.findByRole("checkbox", { name: "North region" }, WAIT),
    ).toBeInTheDocument();
  });
});
// O12 against the code review: closing while it sends, a workspace made in setup, unlisted ones, a cleared draft, and its options.
