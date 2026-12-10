import type { Count } from "@/lib/counts";

export const notificationsFixtures = {
  unreadCount: { count: 2 },
  unreadNone: { count: 0 },
} satisfies Record<string, Count>;
// The unread notifications count fixtures of C1 §6: 2 unread (the export's) and none.
