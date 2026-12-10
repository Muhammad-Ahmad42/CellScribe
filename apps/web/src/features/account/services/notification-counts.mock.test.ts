import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockEvent } from "@/lib/realtime/mocks";

import { notificationListService as list } from "./notification-list-service.mock";
import { resetMockNotifications } from "./notification-list-service.mock";
import { notificationsService as counts } from "./notifications-service.mock";

const WS = "11111111-1111-4111-8111-111111111111";
const OPTIONS = { idempotencyKey: "key-1", ifMatch: null };

async function unreadInList(): Promise<number> {
  let cursor: string | null = null;
  let unread = 0;
  do {
    const page = await list.list(WS, cursor);
    unread += page.data.filter((item) => item.read_at === null).length;
    cursor = page.next_cursor;
  } while (cursor);
  return unread;
}

describe("O3 · the bell's count and the list agree (mock)", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetMockNotifications();
  });

  it.each([
    ["the default", null, 2],
    ["none", "none", 0],
    ["allRead", "allRead", 0],
    ["board", "board", 2],
    ["decided", "decided", 2],
    ["gone", "gone", 2],
    ["long", "long", 3],
    ["workspaceAdmin", "workspaceAdmin", 8],
    ["serviceAlerts", "serviceAlerts", 3],
    ["chainBroken", "chainBroken", 1],
    ["arrived", "arrived", 3],
  ])(
    "O3 counts %s as its list's unread items",
    async (_name, variant, expected) => {
      if (variant) setMockControls({ variants: { account: variant } });
      const { count } = await counts.getUnreadCount(WS);
      expect(count).toBe(expected);
      expect(await unreadInList()).toBe(count);
    },
  );

  it("O3 lowers the count as items are read", async () => {
    const [first] = (await list.list(WS, null)).data;
    await list.markRead(WS, first!.id, OPTIONS);
    await expect(counts.getUnreadCount(WS)).resolves.toEqual({ count: 1 });
    await list.markAllRead(WS, "2026-11-18T05:00:00Z", OPTIONS);
    await expect(counts.getUnreadCount(WS)).resolves.toEqual({ count: 0 });
  });

  it("O3 counts the live arrival once notification.created plays", async () => {
    await counts.getUnreadCount(WS);
    emitMockEvent("notificationCreated");
    await expect(counts.getUnreadCount(WS)).resolves.toEqual({ count: 3 });
    expect(await unreadInList()).toBe(3);
  });
});
// Tests that the mock unread count equals the unread items of O3's mock list for every account variant, after reads and a live arrival.
