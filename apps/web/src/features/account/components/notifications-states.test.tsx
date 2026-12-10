import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";

import {
  atReferenceMorning,
  itemNames,
  openNotifications,
  renderNotifications,
} from "../mocks/account-test-kit";
import { notificationListService } from "../services";

atReferenceMorning();

describe("O3 · notification states", () => {
  it("O3 keeps the dots and says so when mark all read fails", async () => {
    vi.spyOn(notificationListService, "markAllRead").mockRejectedValue({
      kind: "unavailable",
      status: 503,
    });
    renderNotifications();
    const { user, menu } = await openNotifications();
    await user.click(
      await within(menu).findByRole("menuitem", { name: "Mark all read" }),
    );
    expect(
      await screen.findByText(
        "Couldn't mark your notifications as read. Try again.",
      ),
    ).toBeInTheDocument();
    expect(
      itemNames(menu).filter((name) => name?.endsWith(", unread")),
    ).toHaveLength(2);
  });

  it("O3 loads older notifications", async () => {
    setMockControls({ variants: { account: "long" } });
    renderNotifications();
    const { user, menu } = await openNotifications("Notifications, 3 unread");
    const older = await within(menu).findByRole("menuitem", {
      name: "Show older notifications",
    });
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(23);
    await user.click(older);
    await waitFor(() =>
      expect(within(menu).getAllByRole("menuitem")).toHaveLength(43),
    );
    expect(within(menu).getByRole("status")).toHaveTextContent(
      "20 older notifications loaded",
    );
  });

  it.each([
    ["allRead", "Notifications", 0],
    ["workspaceAdmin", "Notifications, 8 unread", 8],
    ["chainBroken", "Notifications, 1 unread", 1],
  ])(
    "O3 shows the bell's number as the list's unread items under %s",
    async (variant, bell, unread) => {
      setMockControls({ variants: { account: variant } });
      renderNotifications();
      const { menu } = await openNotifications(bell);
      await waitFor(() =>
        expect(within(menu).getAllByRole("menuitem").length).toBeGreaterThan(1),
      );
      const names = itemNames(menu).filter((name) =>
        name?.endsWith(", unread"),
      );
      expect(names).toHaveLength(unread);
    },
  );

  it("O3 shows the empty state", async () => {
    setMockControls({ scenario: "empty" });
    renderNotifications();
    const { menu } = await openNotifications("Notifications");
    expect(await within(menu).findByText("No notifications")).toBeVisible();
    expect(
      within(menu).getByText(
        "Approvals waiting for you, alerts, sent reports, finished analyses and held emails show here.",
      ),
    ).toBeInTheDocument();
  });

  it("O3 makes no request without a workspace", async () => {
    const list = vi.spyOn(notificationListService, "list");
    renderNotifications({ organisationId: ORGANISATION.id });
    const { menu } = await openNotifications("Notifications");
    expect(
      within(menu).getByText(
        "Notifications belong to a workspace, and you're not in one yet.",
      ),
    ).toBeInTheDocument();
    expect(list).not.toHaveBeenCalled();
  });

  it.each([
    [
      "unavailable",
      "The server ran into a problem. Nothing was lost.",
      "Reference 4bf92f3577b34da6a3ce929d0e0e4736",
    ],
    [
      "rateLimited",
      "Too many requests. Try again in 30 seconds.",
      "Reference 7c1e9a2b5d3f4e6a8b0c2d4e6f8a1b3c",
    ],
  ])("O3 shows the error state for %s", async (variant, cause, reference) => {
    renderNotifications();
    await screen.findByRole("button", { name: "Notifications, 2 unread" });
    setMockControls({ scenario: "error", variants: { account: variant } });
    const { menu } = await openNotifications();
    const alert = await within(menu).findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load notifications");
    expect(alert).toHaveTextContent(cause);
    expect(alert).toHaveTextContent(reference);
    expect(
      within(alert).getByRole("menuitem", { name: "Retry" }),
    ).toBeInTheDocument();
  });

  it("O3 shows skeleton rows while the first page loads", async () => {
    setMockControls({ scenario: "slow" });
    renderNotifications();
    const { menu } = await openNotifications("Notifications");
    expect(menu.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("O3 marks a decided approval", async () => {
    setMockControls({ variants: { account: "decided" } });
    renderNotifications();
    const { menu } = await openNotifications();
    expect(
      await within(menu).findByRole("menuitem", {
        name: "A note waits for you, NR_0412_2 · 06:41 · Decided, unread",
      }),
    ).toHaveAttribute("href");
  });

  it("O3 disables an item that is gone", async () => {
    setMockControls({ variants: { account: "gone" } });
    renderNotifications();
    const { menu } = await openNotifications();
    const gone = await within(menu).findByRole("menuitem", {
      name: "An email was held in quarantine, No longer available · 06:12, unread",
    });
    expect(gone).toHaveAttribute("aria-disabled", "true");
    expect(gone).not.toHaveAttribute("href");
  });
});
// Tests O3's states: a failed mark all read, older pages, empty, no workspace, error and rate limit, loading, decided and gone.
