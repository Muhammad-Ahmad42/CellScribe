import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  dialog,
  emails,
  fillPerson,
  openInvite,
  send,
  WAIT,
} from "../mocks/invite-people-test-kit";
import { setInviteControls } from "../mocks/invitations-test-kit";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/users",
  useParams: () => ({}),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

describe("O12 · Invite people, the fresh check", () => {
  beforeEach(() => {
    push.mockReset();
    setInviteControls({ variants: { admin: "sendFresh" } });
  });

  it("O12 asks for a fresh check, keeps the list and sends after it", async () => {
    const user = userEvent.setup();
    const { props } = await openInvite();
    await fillPerson(user, 0, { email: "fresh@example.com", role: "Viewer" });
    await user.click(send());
    expect(
      await screen.findByText(
        /Inviting people needs a two-step check from the last 10 minutes/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(emails()[0]).toHaveValue("fresh@example.com");
    expect(props.onSent).not.toHaveBeenCalled();
    await user.click(
      within(dialog()).getByRole("button", { name: "Verify again" }),
    );
    expect(push).toHaveBeenCalledWith(
      expect.stringContaining("returnTo=%2Forg%2Fsample%2Fusers"),
    );
    setInviteControls();
    await user.click(send());
    await vi.waitFor(() => expect(props.onSent).toHaveBeenCalledOnce(), WAIT);
  });
});
// O12's fresh-check test: a send refused for a two-step check shows "Verify again", keeps the list, and sends once the check is fresh.
