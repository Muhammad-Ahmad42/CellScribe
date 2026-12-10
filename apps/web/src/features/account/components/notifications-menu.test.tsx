import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { hrefFor } from "@/lib/navigation";
import { emitMockEvent } from "@/lib/realtime/mocks";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  atReferenceMorning,
  itemNames,
  openNotifications,
  renderNotifications,
} from "../mocks/account-test-kit";
import { noteWaiting } from "../mocks/notification-items";
import type { Notification } from "../schemas/notification-schema";
import { notificationListService } from "../services";

atReferenceMorning();

const workspaceId = NORTH.id;

describe("O3 · notifications", () => {
  it("O3 lists the notifications unread first", async () => {
    renderNotifications();
    const { menu } = await openNotifications();
    await within(menu).findByText("A note waits for you");
    expect(itemNames(menu)).toEqual([
      "Mark all read",
      "A note waits for you, NR_0412_2 · 06:41, unread",
      "An email was held in quarantine, Sender not on the allowlist · 06:12, unread",
      "Daily report sent, Optimisation team · 07:00",
      "Analysis finished, 17 Nov · 31 issues · 06:38",
      "Notification preferences",
    ]);
    expect(menu).toHaveAccessibleDescription(
      "Times in Asia/Riyadh (UTC+03:00)",
    );
  });

  it("O3 opens each kind's page", async () => {
    renderNotifications();
    const { menu } = await openNotifications();
    await within(menu).findByText("A note waits for you");
    const hrefs = within(menu)
      .getAllByRole("menuitem")
      .map((item) => item.getAttribute("href"));
    expect(hrefs).toEqual([
      null,
      hrefFor("worklist.issue", {
        workspaceId,
        issueId: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
      }),
      hrefFor(
        "emailAgent.quarantine",
        { workspaceId },
        { email: "019a8d41-6a2c-7e15-8b3f-2c9d4e1a7b60" },
      ),
      hrefFor("reports.preview", {
        workspaceId,
        reportId: "019a8c5a-1b32-7c43-8d54-9e65af7b8c90",
      }),
      hrefFor("analyses.results", {
        workspaceId,
        runId: "019a8c3a-4e65-7f76-b087-c19daebfc005",
      }),
      hrefFor("account.notifications", {}, { workspace: workspaceId }),
    ]);
  });

  it("O3 links only to this workspace or the account, and treats the rest as gone", async () => {
    const at = (id: number, target: Notification["target"]) => ({
      ...noteWaiting,
      id: `019a8c3f-1a20-7d3b-9e4c-5f6a7b8c9d${String(id).padStart(2, "0")}`,
      target,
    });
    const signIn = { returnTo: "//evil.example" };
    vi.spyOn(notificationListService, "list").mockResolvedValue({
      data: [
        at(10, {
          nav_id: "approvals.queue",
          params: { workspaceId: SOUTH.id },
        }),
        at(11, { nav_id: "auth.signIn", params: {}, query: signIn }),
        at(12, {
          nav_id: "approvals.queue",
          params: { workspaceId },
          query: { tab: "mine", returnTo: "//evil.example" },
        }),
      ],
      next_cursor: null,
    });
    renderNotifications();
    const { menu } = await openNotifications();
    const items = await within(menu).findAllByRole("menuitem", {
      name: /A note waits for you/,
    });
    expect(items.map((item) => item.getAttribute("href"))).toEqual([
      null,
      null,
      hrefFor("approvals.queue", { workspaceId }, { tab: "mine" }),
    ]);
    expect(items[0]).toHaveAttribute("aria-disabled", "true");
    expect(items[1]).toHaveAttribute("aria-disabled", "true");
  });

  it("O3 marks an item read when it is opened and lowers the count", async () => {
    const markRead = vi.spyOn(notificationListService, "markRead");
    renderNotifications();
    const { user, menu } = await openNotifications();
    await user.click(await within(menu).findByText("A note waits for you"));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(markRead).toHaveBeenCalledTimes(1);
    expect(markRead.mock.calls[0]?.[2].idempotencyKey).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Notifications, 1 unread" }),
    ).toBeInTheDocument();
  });

  it("O3 marks everything read and keeps the menu open", async () => {
    const markAll = vi.spyOn(notificationListService, "markAllRead");
    renderNotifications();
    const { user, menu } = await openNotifications();
    await user.click(
      await within(menu).findByRole("menuitem", { name: "Mark all read" }),
    );
    expect(markAll.mock.calls[0]?.[1]).toBe("2026-11-18T04:00:00Z");
    await waitFor(() =>
      expect(
        within(menu).queryByRole("menuitem", { name: "Mark all read" }),
      ).toBeNull(),
    );
    expect(itemNames(menu).some((name) => name?.endsWith(", unread"))).toBe(
      false,
    );
    expect(screen.getByRole("menu", { name: "Notifications" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Notifications", hidden: true }),
    ).toBeInTheDocument();
  });

  it("O3 adds a live notification in place", async () => {
    renderNotifications();
    const { menu } = await openNotifications();
    await within(menu).findByText("A note waits for you");
    act(() => emitMockEvent("notificationCreated"));
    expect(
      await within(menu).findByText("A reply waits for you"),
    ).toBeInTheDocument();
  });

  it("O3 works from the keyboard", async () => {
    const user = userEvent.setup();
    renderNotifications();
    const { menu } = await openNotifications();
    await within(menu).findByText("A note waits for you");
    await user.keyboard("{Escape}");
    const bell = screen.getByRole("button", {
      name: "Notifications, 2 unread",
    });
    await waitFor(() => expect(bell).toHaveFocus());
    expect(bell).toHaveAttribute("aria-haspopup", "menu");
    await user.keyboard("{ArrowDown}");
    const mark = await screen.findByRole("menuitem", { name: "Mark all read" });
    await waitFor(() => expect(mark).toHaveFocus());
    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("menuitem", { name: /A note waits for you/ }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(bell).toHaveFocus();
  });
});
// Tests O3: the board unread first, each kind's page, safe links only, opening marks read, mark all read, a live item and the keyboard.
