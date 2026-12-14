import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { brandingService as brandingHttp } from "./branding-service.http";
import { brandingService as brandingMock } from "./branding-service.mock";
import { libraryActionsService as libraryHttp } from "./library-actions-service.http";
import { libraryActionsService as libraryMock } from "./library-actions-service.mock";
import { serviceHealthService as healthHttp } from "./service-health-service.http";
import { serviceHealthService as healthMock } from "./service-health-service.mock";
import { supportGrantsService as supportHttp } from "./support-grants-service.http";
import { supportGrantsService as supportMock } from "./support-grants-service.mock";
import { workspaceSettingsService as settingsHttp } from "./workspace-settings-service.http";
import { workspaceSettingsService as settingsMock } from "./workspace-settings-service.mock";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const WS = `/v1/workspaces/${NORTH}`;
const write = { idempotencyKey: "key-1", ifMatch: '"4"' };

describe("J6 J13 J20 J21 the live administration services", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  beforeEach(() =>
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "workspace_admin" }),
  );
  afterEach(() => {
    adapter.restore();
    setMockControls(DEFAULT_CONTROLS);
  });

  it("J6 reads and saves the settings with their ETag", async () => {
    const { settings } = await settingsMock.getSettings(NORTH);
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: settings,
      headers: { ETag: '"4"' },
    }));
    await expect(settingsHttp.getSettings(NORTH)).resolves.toEqual({
      settings,
      version: '"4"',
    });
    await settingsHttp.updateSettings(NORTH, {}, write);
    const request = adapter.requests[1];
    expect(request?.method).toBe("patch");
    expect(request?.url).toBe(`${WS}/settings`);
    expect(request?.headers.get("If-Match")).toBe('"4"');
  });

  it("J13 lists, retires and keeps If-Match on a retire", async () => {
    const list = await libraryMock.list(NORTH, { retired: false });
    adapter = installFakeAdapter(() => ({ status: 200, data: list }));
    await libraryHttp.list(NORTH, { retired: true });
    expect(adapter.requests[0]?.url).toBe(`${WS}/library-actions`);
    expect(adapter.requests[0]?.params).toEqual({ retired: true });
    const action = list.data[0];
    adapter.restore();
    adapter = installFakeAdapter(() => ({ status: 200, data: action }));
    await libraryHttp.retire(NORTH, "action-1", write);
    const request = adapter.requests[0];
    expect(request?.method).toBe("post");
    expect(request?.url).toBe(`${WS}/library-actions/action-1/retire`);
    expect(request?.headers.get("If-Match")).toBe('"4"');
  });

  it("J20 saves the name with If-Match", async () => {
    const { branding } = await brandingMock.get(NORTH);
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: branding,
      headers: { ETag: '"5"' },
    }));
    const read = await brandingHttp.saveName(NORTH, { display_name: "North" }, write);
    expect(read.version).toBe('"5"');
    expect(adapter.requests[0]?.method).toBe("patch");
    expect(adapter.requests[0]?.url).toBe(`${WS}/branding`);
  });

  it("J21 reads the service health", async () => {
    const data = await healthMock.get(NORTH);
    adapter = installFakeAdapter(() => ({ status: 200, data }));
    await expect(healthHttp.get(NORTH)).resolves.toEqual(data);
    expect(adapter.requests[0]?.url).toBe(`${WS}/service-health`);
  });

  it("J21 lists grants by state and ends one with If-Match", async () => {
    const page = await supportMock.list(NORTH, "active", null);
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    await supportHttp.list(NORTH, "active", null);
    expect(adapter.requests[0]?.url).toBe(`${WS}/support-grants`);
    expect(adapter.requests[0]?.params).toMatchObject({ state: "active" });
    adapter.restore();
    adapter = installFakeAdapter(() => ({ status: 200, data: page.data[0] }));
    await supportHttp.end(NORTH, "grant-1", write);
    const request = adapter.requests[0];
    expect(request?.url).toBe(`${WS}/support-grants/grant-1/end`);
    expect(request?.headers.get("If-Match")).toBe('"4"');
  });

  it("J6 raises a defect when an answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { bad: 1 } }));
    await expect(settingsHttp.getSettings(NORTH)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live settings, library, branding, health and support services against a fake adapter (J6, J13, J20, J21).
