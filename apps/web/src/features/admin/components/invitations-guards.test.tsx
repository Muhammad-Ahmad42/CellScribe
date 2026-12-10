import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

import {
  renderInvitations,
  setInviteControls,
  testAccess,
  testWords,
} from "../mocks/invitations-test-kit";
import { invitationsService } from "../services";
import { InvitationsScreen } from "./invitations-screen";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/setup/invitations",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const show = () =>
  renderInvitations(
    <InvitationsScreen words={testWords} access={testAccess} />,
  );
const invite = () => screen.getAllByRole("button", { name: "Invite people" });

beforeEach(() => setInviteControls());
afterEach(() => vi.restoreAllMocks());

describe("B6 · Invite your team, guarded (code review 3.2)", () => {
  it("B6 shows Page not found for a workspace that is not there", async () => {
    vi.spyOn(invitationsService, "list").mockRejectedValue(
      appError("not_found", { status: 404 }),
    );
    show();
    expect(
      await screen.findByRole("heading", { name: "Page not found" }, WAIT),
    ).toBeInTheDocument();
  });

  it("B6 says when to try again after a 429", async () => {
    vi.spyOn(invitationsService, "list").mockRejectedValue(
      structuredClone(problemFixtures.rateLimited),
    );
    show();
    expect(
      (await screen.findAllByText(/^Too many requests\./, {}, WAIT)).length,
    ).toBeGreaterThan(0);
  });

  it("B6 puts focus on the header's button after a send from the empty state", async () => {
    setInviteControls({ scenario: "empty" });
    const user = userEvent.setup();
    show();
    await screen.findByText("No one invited yet", {}, WAIT);
    await user.click(invite()[1]!);
    const dialog = await screen.findByRole("dialog", {}, WAIT);
    await within(dialog).findByRole("checkbox", { name: "North region" }, WAIT);
    await user.type(
      within(dialog).getByRole("textbox", { name: "Work email" }),
      "hina.example@example.com",
    );
    await user.click(within(dialog).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Engineer" }));
    await user.click(within(dialog).getByRole("button", { name: /^Send/ }));
    await waitFor(() => expect(invite()[0]).toHaveFocus(), WAIT);
  });
});
// B6 against the code review: 404 in place, the 429 toast, and where focus goes after a send from the empty state.
