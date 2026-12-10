import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { PublicSettings } from "./public-settings";
import type { PublicSettingsService } from "./services/public-settings-service";

export type PublicSettingsStore = ResourceStore<PublicSettings>;

export function createPublicSettingsStore(
  service: PublicSettingsService,
): PublicSettingsStore {
  return createResourceStore<PublicSettings>(
    async () => ({ data: await service.getPublicSettings() }),
    { isEmpty: () => false, invalidatedBy: service.subscribe },
  );
}
// The public settings store (06 §6.4): one read through the service, reloaded when the mock controls change.
