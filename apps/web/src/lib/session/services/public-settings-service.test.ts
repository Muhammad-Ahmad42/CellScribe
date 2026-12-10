import { afterEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  NO_SUPPORT_VARIANT,
  publicSettingsMvp,
  publicSettingsNoSupport,
  publicSettingsV1,
} from "../mocks/public-settings.fixtures";
import { parsePublicSettings } from "../schemas/public-settings-schema";
import { publicSettingsService as live } from "./public-settings-service.http";
import { publicSettingsService as mock } from "./public-settings-service.mock";

afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("the public settings services (06 Q24, A1 §6, O4 §6)", () => {
  it("O4 mock answers the release's fixture, with a mailto contact and a status page", async () => {
    expect(await mock.getPublicSettings()).toEqual(publicSettingsV1);
    setMockControls({ release: "mvp" });
    const mvp = await mock.getPublicSettings();
    expect(mvp).toEqual(publicSettingsMvp);
    expect(mvp.supportUrl).toBe("mailto:support@cellscribe.example");
  });

  it("O4 mock answers no contact under the session's noSupport variant", async () => {
    setMockControls({ variants: { session: NO_SUPPORT_VARIANT } });
    expect(await mock.getPublicSettings()).toEqual({
      ...publicSettingsNoSupport,
      singleSignOn: true,
    });
  });

  it("O4 mock is public: no permission still answers, an error fails", async () => {
    setMockControls({ scenario: "no_permission" });
    expect(await mock.getPublicSettings()).toEqual(publicSettingsV1);
    setMockControls({ scenario: "error" });
    await expect(mock.getPublicSettings()).rejects.toMatchObject({
      kind: "unavailable",
    });
  });

  it("O4 fixtures pass the schema unchanged", () => {
    for (const fixture of [
      publicSettingsMvp,
      publicSettingsV1,
      publicSettingsNoSupport,
    ]) {
      expect(parsePublicSettings(fixture)).toEqual(fixture);
    }
  });

  it("O4 live twin reads the build's addresses, none when unset", async () => {
    expect(await live.getPublicSettings()).toEqual({
      supportUrl: null,
      statusUrl: null,
      privacyUrl: null,
      singleSignOn: false,
    });
  });
});
// Tests the public settings' mock (release, noSupport, scenarios), the fixtures against the schema, and the live twin's build addresses.
