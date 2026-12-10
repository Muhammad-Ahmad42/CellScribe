import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderUsers, setUsersControls } from "../mocks/users-test-kit";
import { usersService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/users",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const table = (name: string) => screen.findByRole("table", { name }, WAIT);
const people = () => table("People in Sample Telecom");
const invitations = () => table("Invitations in Sample Telecom");
const rowOf = (frame: HTMLElement, text: string) =>
  within(frame)
    .getAllByRole("row")
    .find((row) => row.textContent?.includes(text))!;

describe("J3 · Users writes", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setUsersControls({ variants: { admin: "usersAllStates" } });
  });

  it("J3 resends an invitation", async () => {
    const spy = vi.spyOn(usersService, "changeInvitation");
    renderUsers({ search: "?tab=invitations" });
    const frame = await invitations();
    const row = rowOf(frame, "nadia.karim@example.com");
    expect(row).toHaveTextContent("Expired 15 Nov");
    await userEvent.click(
      within(row).getByRole("button", {
        name: "Resend the invitation to nadia.karim@example.com",
      }),
    );
    expect(
      await screen.findByText(
        "Invitation sent again · nadia.karim@example.com",
      ),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[3].idempotencyKey).toMatch(/\S/);
    expect(rowOf(frame, "nadia.karim")).toHaveTextContent(
      "Sent 18 Nov · expires 25 Nov",
    );
    expect(rowOf(frame, "nadia.karim")).toHaveTextContent("Waiting to join");
  });

  it("J3 gives the copy of a 409 and a 429 on resend", async () => {
    setUsersControls({ variants: { admin: "usersWriteConflict" } });
    const view = renderUsers({ search: "?tab=invitations" });
    const row = rowOf(await invitations(), "sara.nasser@example.com");
    await userEvent.click(within(row).getByRole("button", { name: /^Resend/ }));
    expect(
      await screen.findByText(
        "This invitation is no longer open. The list is up to date.",
      ),
    ).toBeInTheDocument();
    view.unmount();
    setUsersControls({ variants: { admin: "usersWriteRateLimited" } });
    renderUsers({ search: "?tab=invitations" });
    const again = rowOf(await invitations(), "sara.nasser@example.com");
    await userEvent.click(
      within(again).getByRole("button", { name: /^Resend/ }),
    );
    expect(
      await screen.findByText("Too many requests. Try again in 30 seconds."),
    ).toBeInTheDocument();
  });

  it("J3 reactivates an account and withdraws an invitation", async () => {
    renderUsers();
    const frame = await people();
    await userEvent.click(
      within(frame).getByRole("button", { name: "Reactivate Hamza Qureshi" }),
    );
    expect(
      await screen.findByText(
        "Account turned on · Hamza Qureshi. Give them access in Workspace access.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open Workspace access" }),
    ).toBeInTheDocument();
    const hamza = rowOf(frame, "Hamza Qureshi");
    expect(hamza).toHaveTextContent("Active");
    expect(hamza).toHaveTextContent("No workspace");
    await userEvent.click(screen.getByRole("tab", { name: /Invitations/ }));
    const sara = rowOf(await invitations(), "sara.nasser@example.com");
    await userEvent.click(
      within(sara).getByRole("button", { name: /^Withdraw/ }),
    );
    const dialog = await screen.findByRole("alertdialog", {}, WAIT);
    expect(dialog).toHaveTextContent(
      "Withdraw the invitation for sara.nasser@example.com?",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Withdraw invitation" }),
    );
    expect(
      await screen.findByText("Invitation withdrawn · sara.nasser@example.com"),
    ).toBeInTheDocument();
    expect(rowOf(await invitations(), "sara.nasser")).toHaveTextContent(
      "Withdrawn 18 Nov 2026",
    );
  });

  it("J3 deactivates an account only after confirming", async () => {
    const spy = vi.spyOn(usersService, "changePerson");
    renderUsers();
    const frame = await people();
    const button = within(frame).getByRole("button", {
      name: "Deactivate Muhammad Aziz",
    });
    await userEvent.click(button);
    let dialog = await screen.findByRole("alertdialog", {}, WAIT);
    expect(dialog).toHaveTextContent("Deactivate Muhammad Aziz?");
    expect(dialog).toHaveTextContent(
      "Muhammad Aziz approves notes and reports in North region.",
    );
    expect(dialog).not.toHaveTextContent("other organisation");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Keep the account" }),
    );
    expect(spy).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(button).toHaveFocus());
    await userEvent.click(button);
    dialog = await screen.findByRole("alertdialog", {}, WAIT);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Deactivate account" }),
    );
    expect(
      await screen.findByText("Account deactivated · Muhammad Aziz"),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(rowOf(frame, "Muhammad Aziz")).toHaveTextContent("Deactivated");
  });

  it("J3 offers Retry when a deactivation times out", async () => {
    setUsersControls({ variants: { admin: "usersWriteTimeout" } });
    renderUsers();
    const frame = await people();
    await userEvent.click(
      within(frame).getByRole("button", { name: "Deactivate Bilal Ahmed" }),
    );
    const dialog = await screen.findByRole("alertdialog", {}, WAIT);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Deactivate account" }),
    );
    expect(
      await screen.findByText(
        "Couldn't deactivate Bilal Ahmed. The request timed out.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(rowOf(frame, "Bilal Ahmed")).toHaveTextContent("Active");
  });
});
// J3's write tests: resend with its key, 409 and 429 copy, reactivate and withdraw, deactivate after O13, and Retry after a time-out.
