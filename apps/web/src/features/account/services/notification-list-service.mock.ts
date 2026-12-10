import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  markMockRead,
  markMockReadUpTo,
  mockItems,
} from "../mocks/notification-mock-state";
import type {
  Notification,
  NotificationPage,
} from "../schemas/notification-schema";
import {
  NOTIFICATIONS_PAGE_SIZE,
  type NotificationListService,
} from "./notification-list-service";

export { resetMockNotifications } from "../mocks/notification-mock-state";

const SOURCE = "account";
const EMPTY_PAGE: NotificationPage = { data: [], next_cursor: null };

function pageOf(items: Notification[], cursor: string | null) {
  const start = cursor ? Number(cursor.replace("offset-", "")) || 0 : 0;
  const end = start + NOTIFICATIONS_PAGE_SIZE;
  return {
    data: items.slice(start, end),
    next_cursor: end < items.length ? `offset-${end}` : null,
  };
}

export const notificationListService: NotificationListService = {
  list(workspaceId, cursor) {
    return runMock(SOURCE, () => pageOf(mockItems(workspaceId), cursor), {
      empty: EMPTY_PAGE,
    });
  },
  markRead(workspaceId, notificationId) {
    return runMock(SOURCE, () => markMockRead(workspaceId, notificationId));
  },
  markAllRead(workspaceId, upTo) {
    return runMock(SOURCE, () => ({
      count: markMockReadUpTo(workspaceId, upTo),
    }));
  },
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock notification list: the shared mock state's fixture for the variant, 20 a page, with its kept reads and live arrival.
