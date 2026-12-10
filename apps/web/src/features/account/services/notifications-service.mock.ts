import { type Count } from "@/lib/counts";
import { onMockControlsChanged, runMock } from "@/lib/mock";

import { mockUnreadCount } from "../mocks/notification-mock-state";
import { notificationsFixtures } from "../mocks/notifications.fixtures";
import type { NotificationsService } from "./notifications-service";

const SOURCE = "account";

export const notificationsService: NotificationsService = {
  getUnreadCount: (workspaceId) =>
    runMock(SOURCE, (): Count => ({ count: mockUnreadCount(workspaceId) }), {
      empty: notificationsFixtures.unreadNone,
    }),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock unread count: the unread items of O3's mock list for the same variant and reads, so the bell and the list agree.
