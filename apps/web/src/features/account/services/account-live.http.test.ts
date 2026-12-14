import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { notificationPreferencesService as prefsHttp } from "./notification-preferences-service.http";
import { notificationPreferencesService as prefsMock } from "./notification-preferences-service.mock";
import { profileService as profileHttp } from "./profile-service.http";
import { profileService as profileMock } from "./profile-service.mock";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const write = { idempotencyKey: "key-1", ifMatch: '"2"' };

describe("J1 J2 the live account services", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  beforeEach(() =>
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "organisation_admin" }),
  );
  afterEach(() => {
    adapter.restore();
    setMockControls(DEFAULT_CONTROLS);
  });
  it("J2 replaces the notification choices with a key", async () => {
    const data = await prefsMock.get(NORTH);
    adapter = installFakeAdapter(() => ({ status: 200, data }));
    await prefsHttp.replace(NORTH, { preferences: [] }, write);
    const request = adapter.requests[0];
    expect(request?.method).toBe("put");
    expect(request?.url).toBe(
      `/v1/workspaces/${NORTH}/notification-preferences`,
    );
    expect(request?.headers.get("Idempotency-Key")).toBe("key-1");
  });

  it("J1 updates the profile with If-Match and keeps the ETag", async () => {
    const { user } = await profileMock.getProfile();
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: user,
      headers: { ETag: '"9"' },
    }));
    const read = await profileHttp.updateProfile(
      { display_name: "Sam" },
      write,
    );
    expect(read.version).toBe('"9"');
    expect(adapter.requests[0]?.method).toBe("patch");
    expect(adapter.requests[0]?.url).toBe("/v1/me");
    expect(adapter.requests[0]?.headers.get("If-Match")).toBe('"2"');
  });
});
// Tests the live notification choices and profile services against a fake adapter (J1, J2).
