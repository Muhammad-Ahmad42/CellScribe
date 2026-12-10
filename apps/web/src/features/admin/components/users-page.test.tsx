import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import { renderUsers, setUsersControls } from "../mocks/users-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/users",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const peopleTable = () =>
  screen.findByRole("table", { name: "People in Sample Telecom" }, WAIT);
const invitationsTable = () =>
  screen.findByRole("table", { name: "Invitations in Sample Telecom" }, WAIT);

describe("J3 · Users", () => {
  beforeEach(() => setUsersControls());

  it("J3 lists everyone in the organisation with their roles", async () => {
    renderUsers();
    const rows = within(await peopleTable()).getAllByRole("row");
    expect(rows).toHaveLength(5);
    expect(rows[2]).toHaveTextContent("Layla Haddad · you");
    expect(rows[2]).toHaveTextContent("layla.haddad@example.com");
    expect(within(rows[2]!).getByText("Organisation admin")).toBeVisible();
    expect(rows[3]).toHaveTextContent("North region, Manager");
    expect(rows[3]).toHaveTextContent("South region, Viewer");
    expect(within(rows[3]!).getByText("Active")).toBeVisible();
    expect(screen.getByRole("tab", { name: "People, 4" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Invitations, 4" })).toBeVisible();
    expect(
      screen.getByText(
        "Everyone in Sample Telecom, the workspaces they work in and their role in each.",
      ),
    ).toBeVisible();
  });

  it("J3 lists the organisation's invitations with their state", async () => {
    setUsersControls({ variants: { admin: "usersAllStates" } });
    renderUsers({ search: "?tab=invitations" });
    const frame = within(await invitationsTable());
    expect(frame.getAllByRole("row")).toHaveLength(7);
    expect(frame.getAllByText("Sent 18 Nov · expires 25 Nov")).toHaveLength(2);
    expect(frame.getByText("Joined 18 Nov 2026 · 11:20")).toBeVisible();
    expect(frame.getByText("Expired 15 Nov")).toBeVisible();
    expect(frame.getByText("Withdrawn 18 Nov 2026")).toBeVisible();
    expect(frame.getAllByText("Layla Haddad")).toHaveLength(6);
    expect(
      screen.getAllByText("Times in Asia/Riyadh · UTC+03:00")[0],
    ).toBeVisible();
  });

  it("J3 keeps its tab in the URL", async () => {
    const onUrlUpdate = vi.fn();
    renderUsers({ search: "?tab=nonsense", onUrlUpdate });
    expect(
      screen.getByRole("tab", { name: /People/, selected: true }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("tab", { name: /Invitations/ }));
    expect(onUrlUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ queryString: "?tab=invitations" }),
    );
    expect(await invitationsTable()).toBeVisible();
  });

  it("J3 explains why an account can't be deactivated", async () => {
    setUsersControls({ variants: { admin: "usersAllStates" } });
    renderUsers();
    const frame = within(await peopleTable());
    const own = frame.getByRole("button", { name: "Deactivate Layla Haddad" });
    expect(own).toHaveAttribute("aria-disabled", "true");
    expect(own).toHaveAccessibleDescription(
      "You can't deactivate your own account.",
    );
    const admin = frame.getByRole("button", {
      name: "Deactivate Noor Siddiqui",
    });
    expect(admin).toHaveAccessibleDescription(
      "The CellScribe team manages organisation admins.",
    );
    expect(screen.getAllByText("No workspace").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Deactivated 19 Nov 2026 by Layla Haddad").length,
    ).toBeGreaterThan(0);
  });

  it("J3 shows its states", async () => {
    setUsersControls({ variants: { admin: "usersInvitationsFail" } });
    renderUsers({ search: "?tab=invitations" });
    expect(
      await screen.findByText("Couldn't load the invitations", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("The server ran into a problem. Nothing was lost."),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("tab", { name: /People/ }));
    expect(await peopleTable()).toBeVisible();
  });

  it("J3 shows the empty Invitations state and a 429 on a read", async () => {
    setUsersControls({ scenario: "empty" });
    const view = renderUsers({ search: "?tab=invitations" });
    expect(
      await screen.findByText("No invitations yet", {}, WAIT),
    ).toBeVisible();
    view.unmount();
    setUsersControls({ variants: { admin: "usersReadRateLimited" } });
    renderUsers();
    expect(
      await screen.findByText("Couldn't load the people", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getAllByText("Too many requests. Try again in 30 seconds.").length,
    ).toBeGreaterThan(0);
  });

  it("J3 shows Access denied in place on a 403", async () => {
    setUsersControls({ scenario: "no_permission" });
    renderUsers();
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });

  it("J3 loads the next page of people", async () => {
    setUsersControls({ variants: { admin: "usersLong" } });
    renderUsers();
    const frame = await peopleTable();
    expect(within(frame).getAllByRole("row")).toHaveLength(51);
    const [more] = screen.getAllByRole("button", { name: "Show more" });
    await userEvent.click(more!);
    await vi.waitFor(
      () => expect(within(frame).getAllByRole("row")).toHaveLength(61),
      WAIT,
    );
    expect(screen.getByText("10 more people loaded")).toBeInTheDocument();
    setMockControls({ scenario: "default" });
  });
});
// J3's unit tests: both lists, the tab in the URL, withheld reasons, a tab failing alone, empty, 429, 403 and the next page.
