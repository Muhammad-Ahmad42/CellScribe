import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { rolesService as rolesHttp } from "./roles-service.http";
import { rolesService as rolesMock } from "./roles-service.mock";
import { usersService as usersHttp } from "./users-service.http";
import { usersService as usersMock } from "./users-service.mock";

const ORG = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f01";
const write = { idempotencyKey: "key-1", ifMatch: '"2"' };

describe("J3 the live people and roles services", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  beforeEach(() =>
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "organisation_admin" }),
  );
  afterEach(() => {
    adapter.restore();
    setMockControls(DEFAULT_CONTROLS);
  });
  it("J3 lists people and deactivates one with a key only", async () => {
    const page = await usersMock.listPeople(ORG, { limit: 50, cursor: null });
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    await usersHttp.listPeople(ORG, { limit: 50, cursor: null });
    expect(adapter.requests[0]?.url).toBe(`/v1/organisations/${ORG}/users`);
    adapter.restore();
    adapter = installFakeAdapter(() => ({ status: 200, data: page.data[0] }));
    await usersHttp.changePerson(ORG, "u-1", "deactivate", write);
    const request = adapter.requests[0];
    expect(request?.url).toBe(`/v1/organisations/${ORG}/users/u-1/deactivate`);
    expect(request?.headers.has("If-Match")).toBe(false);
  });

  it("J3 reads the role table", async () => {
    const data = await rolesMock.getTable(ORG);
    adapter = installFakeAdapter(() => ({ status: 200, data }));
    await expect(rolesHttp.getTable(ORG)).resolves.toEqual(data);
    expect(adapter.requests[0]?.url).toBe(`/v1/organisations/${ORG}/roles`);
  });
});
// Tests the live people and roles services against a fake adapter (J3).
