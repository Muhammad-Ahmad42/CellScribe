import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  NotificationPreferences,
  NotificationPreferencesUpdate,
} from "../schemas/notification-preferences-schema";
import {
  type NotificationPreferencesService,
  notificationPreferencesService,
} from "../services";

export type PreferencesStore = ResourceStore<NotificationPreferences>;

const EVENTS = ["reset"] as const;

export function preferencesSource(
  workspaceId: string,
  service: NotificationPreferencesService = notificationPreferencesService,
): ReadSource<NotificationPreferences> {
  return {
    key: `account.notification-preferences:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<NotificationPreferences>(
        async ({ signal }) => ({
          data: await service.get(workspaceId, { signal }),
        }),
        { isEmpty: (answer) => answer.preferences.length === 0 },
      ),
  };
}

export function savePreferences(
  store: PreferencesStore,
  workspaceId: string,
  body: NotificationPreferencesUpdate,
) {
  return store.getState().write(
    "save",
    async (options) => ({
      data: await notificationPreferencesService.replace(
        workspaceId,
        body,
        options,
      ),
    }),
    { version: null, body },
  );
}
// J2's store: the person's choices in one workspace, read once per visit, and the whole set saved with one key per body.
