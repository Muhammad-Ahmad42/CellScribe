import { render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CountFrame } from "@/lib/counts/count-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockEvent } from "@/lib/realtime/mocks";

import { notificationsService } from "../services";
import {
  NotificationsTrigger,
  type NotificationsWords,
} from "./notifications-trigger";

const words: NotificationsWords = {
  label: "Notifications",
  unread: "Notifications, {count} unread",
  notLoaded: "Notifications, unread count not loaded",
};

function renderBell(onClick?: () => void) {
  return render(
    <CountFrame>
      <NotificationsTrigger words={words} onClick={onClick} data-extra="yes" />
    </CountFrame>,
  );
}

function dotOf(button: HTMLElement) {
  return button.querySelector("span[aria-hidden='true']");
}

describe("NotificationsTrigger (C1 §6, §8)", () => {
  beforeEach(() => setMockControls(DEFAULT_CONTROLS));
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("is named Notifications, with no dot, while loading", () => {
    renderBell();
    const button = screen.getByRole("button", { name: "Notifications" });
    expect(dotOf(button)).toBeNull();
  });

  it("names the unread count and shows the dot", async () => {
    renderBell();
    const button = await screen.findByRole("button", {
      name: "Notifications, 2 unread",
    });
    expect(dotOf(button)).not.toBeNull();
  });

  it("has no dot and the plain name at 0", async () => {
    setMockControls({ variants: { account: "none" } });
    const read = vi.spyOn(notificationsService, "getUnreadCount");
    renderBell();
    await vi.waitFor(() => expect(read).toHaveBeenCalled());
    await act(async () => {
      await read.mock.results[0]?.value;
    });
    const button = screen.getByRole("button", { name: "Notifications" });
    expect(dotOf(button)).toBeNull();
  });

  it("says the count did not load, with no dot, on error", async () => {
    setMockControls({ scenario: "error" });
    renderBell();
    const button = await screen.findByRole("button", {
      name: "Notifications, unread count not loaded",
    });
    expect(dotOf(button)).toBeNull();
  });

  it("still loads in the partial scenario", async () => {
    setMockControls({ scenario: "partial" });
    renderBell();
    expect(
      await screen.findByRole("button", { name: "Notifications, 2 unread" }),
    ).toBeInTheDocument();
  });

  it("forwards its props to the button", async () => {
    const onClick = vi.fn();
    renderBell(onClick);
    const button = await screen.findByRole("button", {
      name: "Notifications, 2 unread",
    });
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("data-extra", "yes");
  });

  it("fetches nothing when disabled", async () => {
    const read = vi.spyOn(notificationsService, "getUnreadCount");
    render(
      <CountFrame>
        <NotificationsTrigger words={words} enabled={false} />
      </CountFrame>,
    );
    await act(async () => undefined);
    expect(read).not.toHaveBeenCalled();
  });

  it("refreshes when a notification is created", async () => {
    vi.spyOn(notificationsService, "getUnreadCount")
      .mockResolvedValueOnce({ count: 2 })
      .mockResolvedValue({ count: 5 });
    renderBell();
    await screen.findByRole("button", { name: "Notifications, 2 unread" });
    act(() => emitMockEvent("notificationCreated"));
    expect(
      await screen.findByRole("button", { name: "Notifications, 5 unread" }),
    ).toBeInTheDocument();
  });
});
// Tests the bell: loading, 2 unread, 0, error, forwarded props, disabled, and the refresh on a live event.
