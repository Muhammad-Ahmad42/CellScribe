import { resetStoredPreferences } from "@/lib/preferences/services/preferences-service.memory";
import { preferencesService } from "@/lib/preferences/services";

import { applyStoredTheme, useThemeStore } from "./theme-store";

beforeEach(() => resetStoredPreferences());

describe("K9 preferences", () => {
  it("K9 keeps Dark across a restart of the stores", async () => {
    useThemeStore.getState().setTheme("midnight");
    useThemeStore.setState({ theme: "daylight" });
    await applyStoredTheme();
    expect(useThemeStore.getState().theme).toBe("midnight");
  });

  it("K9 keeps the distance unit beside the theme", async () => {
    await preferencesService.writePreferences({ distance: "imperial" });
    useThemeStore.getState().setTheme("midnight");
    expect(await preferencesService.readPreferences()).toEqual({
      theme: "midnight",
      distance: "imperial",
    });
  });
});
// Tests for the phone's kept preferences: the theme and the distance unit outlast a restart of the stores.
