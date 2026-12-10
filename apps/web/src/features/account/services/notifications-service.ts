import type { Count } from "@/lib/counts";

export interface NotificationsService {
  getUnreadCount(workspaceId: string): Promise<Count>;
  subscribe?(listener: () => void): () => void;
}
// The notifications service: how many notifications are unread for the person in a workspace, and the mock's change signal.
