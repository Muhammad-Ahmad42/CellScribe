import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";
import { subscribeMockStream } from "@/lib/realtime/mocks";

import type { Notification } from "../schemas/notification-schema";
import { NORTH_ID } from "./notification-items";
import {
  type NotificationListFixture,
  notificationListFixtures,
} from "./notification-list.fixtures";

const SOURCE = "account";

const mock = {
  key: "",
  reads: new Map<string, string>(),
  arrived: false,
  stopStream: null as (() => void) | null,
};

const stamp = () => new Date(now()).toISOString();

function fixtureName(): NotificationListFixture {
  const variant = variantFor(SOURCE);
  if (variant === "none") return "allRead";
  if (variant && variant in notificationListFixtures) {
    return variant as NotificationListFixture;
  }
  return mock.arrived ? "arrived" : "board";
}

function followStream() {
  mock.stopStream ??= subscribeMockStream((step) => {
    if (step.kind === "event" && step.event.type === "notification.created") {
      mock.arrived = true;
    }
  });
}

export function mockItems(workspaceId: string): Notification[] {
  followStream();
  const name = fixtureName();
  if (name !== mock.key) {
    mock.key = name;
    mock.reads.clear();
  }
  const items: Notification[] = notificationListFixtures[name];
  return items.map((item) => ({
    ...structuredClone(item),
    read_at: item.read_at ?? mock.reads.get(item.id) ?? null,
    target: item.target && {
      ...item.target,
      params: { ...item.target.params, workspaceId: workspaceId || NORTH_ID },
    },
  }));
}

export function mockUnreadCount(workspaceId: string): number {
  return mockItems(workspaceId).filter((item) => item.read_at === null).length;
}

export function markMockRead(workspaceId: string, id: string): void {
  mockItems(workspaceId);
  mock.reads.set(id, stamp());
}

export function markMockReadUpTo(workspaceId: string, upTo: string): number {
  const unread = mockItems(workspaceId).filter(
    (item) => item.read_at === null && item.created_at <= upTo,
  );
  for (const item of unread) mock.reads.set(item.id, stamp());
  return unread.length;
}

export function resetMockNotifications() {
  mock.key = "";
  mock.reads.clear();
  mock.arrived = false;
  mock.stopStream?.();
  mock.stopStream = null;
}
// Mock only: the one notification state both account mocks read, so the bell's count and O3's list agree under every variant.
