import type { WriteOptions } from "@/lib/store";

import type {
  NotificationPreferences,
  NotificationPreferencesUpdate,
} from "../schemas/notification-preferences-schema";

export interface NotificationPreferencesService {
  get(
    workspaceId: string,
    options?: { signal?: AbortSignal },
  ): Promise<NotificationPreferences>;
  replace(
    workspaceId: string,
    body: NotificationPreferencesUpdate,
    options: WriteOptions,
  ): Promise<NotificationPreferences>;
}
// J2's service (J2 §6, §7): the person's choices in one workspace, and the whole set replaced with an Idempotency-Key.
