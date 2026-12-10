import { onMockControlsChanged, runMock } from "@/lib/mock";
import { getMockControls, scenarioFor, variantFor } from "@/lib/mock/controls";

import { publicSettingsFor } from "../mocks/public-settings.fixtures";
import type {
  PublicSettings,
  PublicSettingsService,
} from "./public-settings-service";

const SOURCE = "session";

function settings(): PublicSettings {
  return publicSettingsFor(getMockControls().release, variantFor(SOURCE));
}

export const publicSettingsService: PublicSettingsService = {
  getPublicSettings: () =>
    scenarioFor(SOURCE) === "no_permission"
      ? Promise.resolve(settings())
      : runMock(SOURCE, settings),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock public settings (06 Q24): the release's fixture, or none set under the session's noSupport variant; public, so never a 403.
