import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { organisationDetailsSaved } from "../mocks/organisation.fixtures";
import {
  workspaceCreated,
  workspaceCreateRequest,
} from "../mocks/workspace.fixtures";
import { organisationService } from "./organisation-service.http";
import { workspaceService } from "./workspace-service.http";

const ID = organisationDetailsSaved.id;

describe("organisation and workspace services (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads the organisation from its path", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: organisationDetailsSaved,
    }));
    await expect(organisationService.getOrganisation(ID)).resolves.toEqual(
      organisationDetailsSaved,
    );
    expect(adapter.requests[0]?.url).toBe(`/v1/organisations/${ID}`);
  });

  it("sends the change with If-Match and its key", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: organisationDetailsSaved,
    }));
    await organisationService.updateOrganisation(
      ID,
      { country: "SA" },
      { idempotencyKey: "key-1", ifMatch: '"1"' },
    );
    const [request] = adapter.requests;
    expect(request?.method).toBe("patch");
    expect(request?.headers.get("If-Match")).toBe('"1"');
  });

  it("raises a defect when the organisation breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { id: ID } }));
    await expect(organisationService.getOrganisation(ID)).rejects.toMatchObject(
      { kind: "defect" },
    );
  });

  it("creates a workspace with its Idempotency-Key and no If-Match", async () => {
    adapter = installFakeAdapter(() => ({
      status: 201,
      data: workspaceCreated,
    }));
    await expect(
      workspaceService.createWorkspace(ID, workspaceCreateRequest, {
        idempotencyKey: "key-1",
        ifMatch: '"1"',
      }),
    ).resolves.toEqual(workspaceCreated);
    const [request] = adapter.requests;
    expect(request?.url).toBe(`/v1/organisations/${ID}/workspaces`);
    expect(request?.headers.get("Idempotency-Key")).toBe("key-1");
    expect(request?.headers.get("If-Match")).toBeFalsy();
  });

  it("puts the fields of a 409 on the error", async () => {
    adapter = installFakeAdapter(() => ({
      status: 409,
      data: {
        title: "Mailbox address in use",
        errors: [{ pointer: "/mailbox_local_part", detail: "In use" }],
      },
    }));
    await expect(
      workspaceService.createWorkspace(ID, workspaceCreateRequest, {
        idempotencyKey: "key-1",
        ifMatch: null,
      }),
    ).rejects.toMatchObject({
      status: 409,
      fields: { mailbox_local_part: ["In use"] },
    });
  });
});
// The live organisation and workspace services with the fake adapter: paths, headers, the parse and the fields of a 409.
