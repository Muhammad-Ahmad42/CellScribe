import { DEPLOYMENT_ADDRESSES } from "@/config/support";

import { parsePublicSettings } from "../schemas/public-settings-schema";
import type { PublicSettingsService } from "./public-settings-service";

export const publicSettingsService: PublicSettingsService = {
  getPublicSettings: async () =>
    parsePublicSettings({
      supportUrl: DEPLOYMENT_ADDRESSES.supportUrl,
      statusUrl: DEPLOYMENT_ADDRESSES.statusUrl,
      privacyUrl: null,
      singleSignOn: false,
    }),
};
// The live public settings until Phase 4 serves them (06 Q24): the build's support and status addresses, checked by the Zod schema.
