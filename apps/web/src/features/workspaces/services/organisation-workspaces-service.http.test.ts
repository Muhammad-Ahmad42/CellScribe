import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { ORGANISATION, SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  southRow,
  workspacesFixtures,
} from "../mocks/organisation-workspaces.fixtures";
import { organisationWorkspacesService as service } from "./organisation-workspaces-service.http";

const PATH = `/v1/organisations/${ORGANISATION.id}/workspaces`;

describe("I1 organisation workspaces service (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("I1 reads a page with its limit and cursor", async () => {
    const page = { data: workspacesFixtures.sampleTelecom, next_cursor: null };
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    await expect(
      service.listWorkspaces(ORGANISATION.id, "abc"),
    ).resolves.toEqual(page);
    const [request] = adapter.requests;
    expect(request?.url).toBe(PATH);
    expect(request?.params).toEqual({ limit: 50, cursor: "abc" });
  });

  it("I1 posts the admin with its Idempotency-Key", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: southRow }));
    await service.assignMeAdmin(ORGANISATION.id, SOUTH.id, "user-1", {
      idempotencyKey: "key-1",
      ifMatch: null,
    });
    const [request] = adapter.requests;
    expect(request?.method).toBe("post");
    expect(request?.url).toBe(`${PATH}/${SOUTH.id}/admins`);
    expect(request?.headers.get("Idempotency-Key")).toBe("key-1");
    expect(JSON.parse(String(request?.data))).toEqual({ user_id: "user-1" });
  });

  it("I1 raises a defect when the answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { data: [{}] } }));
    await expect(service.listWorkspaces(ORGANISATION.id)).rejects.toMatchObject(
      {
        kind: "defect",
      },
    );
  });
});
// Unit tests of I1's live service: the list's path, limit and cursor, the admins POST and its key, and a broken answer as a defect.
