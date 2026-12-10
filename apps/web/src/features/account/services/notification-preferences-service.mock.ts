import { runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import {
  mockPreferences,
  saveFailureFor,
  saveMockPreferences,
} from "../mocks/notification-preferences-mock-state";
import { notificationPreferencesFixtures } from "../mocks/notification-preferences.fixtures";
import type { NotificationPreferencesService } from "./notification-preferences-service";

const SOURCE = "account";

export const notificationPreferencesService: NotificationPreferencesService = {
  get(workspaceId) {
    const empty = {
      ...notificationPreferencesFixtures.empty,
      workspace_id: workspaceId,
    };
    return runMock(
      SOURCE,
      () => mockPreferences(workspaceId, variantFor(SOURCE)),
      { empty },
    );
  },
  replace(workspaceId, body, options) {
    return runMock(SOURCE, () => {
      const variant = variantFor(SOURCE);
      const failure = saveFailureFor(variant);
      if (failure) throw failure;
      return saveMockPreferences(
        workspaceId,
        variant,
        options.idempotencyKey,
        body,
      );
    });
  },
};
// The mock notification preferences: the fixture or the stored set for the variant, none when empty, and a save that may fail.
