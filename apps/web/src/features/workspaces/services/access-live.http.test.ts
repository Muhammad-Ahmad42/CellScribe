import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { membershipsService as membersHttp } from "./memberships-service.http";
import { membershipsService as membersMock } from "./memberships-service.mock";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const ORG = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f01";
const write = { idempotencyKey: "key-1", ifMatch: '"2"' };
const query = { workspace: null, limit: 50, cursor: null };

describe("J4 the live memberships service", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  beforeEach(() =>
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "organisation_admin" }),
  );
  afterEach(() => {
    adapter.restore();
    setMockControls(DEFAULT_CONTROLS);
  });
  it("J4 lists memberships with the workspace and cursor as query", async () => {
    const page = await membersMock.list(ORG, query);
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    await membersHttp.list(ORG, { workspace: NORTH, limit: 20, cursor: "c1" });
    expect(adapter.requests[0]?.url).toBe(
      `/v1/organisations/${ORG}/memberships`,
    );
    expect(adapter.requests[0]?.params).toEqual({
      workspace: NORTH,
      limit: 20,
      cursor: "c1",
    });
  });

  it("J4 changes a role with If-Match", async () => {
    const page = await membersMock.list(ORG, query);
    adapter = installFakeAdapter(() => ({ status: 200, data: page.data[0] }));
    await membersHttp.changeRole(ORG, "m-1", "viewer", write);
    const request = adapter.requests[0];
    expect(request?.method).toBe("patch");
    expect(request?.url).toBe(`/v1/organisations/${ORG}/memberships/m-1`);
    expect(request?.headers.get("If-Match")).toBe('"2"');
    expect(JSON.parse(String(request?.data))).toEqual({ role: "viewer" });
  });
});
// Tests the live memberships service against a fake adapter (J4).
