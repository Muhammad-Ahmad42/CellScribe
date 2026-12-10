import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { invitationOptionsFixtures } from "../mocks/invitation-options.fixtures";
import {
  invitationsSent,
  invitationsSendRequest,
  invitationsSetup,
} from "../mocks/invitations.fixtures";
import { invitationsService } from "./invitations-service.http";

const ORGANISATION = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";

describe("invitations service (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads a page of the workspace's invitations with its cursor", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: invitationsSetup,
    }));
    await expect(
      invitationsService.list(NORTH.id, { limit: 50, cursor: "next" }),
    ).resolves.toEqual(invitationsSetup);
    const [request] = adapter.requests;
    expect(request?.url).toBe(`/v1/workspaces/${NORTH.id}/invitations`);
    expect(request?.params).toEqual({ limit: 50, cursor: "next" });
  });

  it("reads the workspaces and roles from the options path", async () => {
    const data = invitationOptionsFixtures.sampleTelecom;
    adapter = installFakeAdapter(() => ({ status: 200, data }));
    await expect(invitationsService.getOptions(ORGANISATION)).resolves.toEqual(
      data,
    );
    expect(adapter.requests[0]?.url).toBe(
      `/v1/organisations/${ORGANISATION}/memberships/options`,
    );
  });

  it("sends with an Idempotency-Key and no If-Match", async () => {
    adapter = installFakeAdapter(() => ({
      status: 201,
      data: invitationsSent,
    }));
    await expect(
      invitationsService.send(ORGANISATION, invitationsSendRequest, {
        idempotencyKey: "key-1",
        ifMatch: '"1"',
      }),
    ).resolves.toEqual(invitationsSent);
    const [request] = adapter.requests;
    expect(request?.method).toBe("post");
    expect(request?.url).toBe(`/v1/organisations/${ORGANISATION}/invitations`);
    expect(request?.headers.get("Idempotency-Key")).toBe("key-1");
    expect(request?.headers.get("If-Match")).toBeFalsy();
  });

  it("raises a defect when the list breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { data: [{}] } }));
    await expect(
      invitationsService.list(NORTH.id, { limit: 50, cursor: null }),
    ).rejects.toMatchObject({ kind: "defect" });
  });

  it("puts the rows' codes on a 422", async () => {
    adapter = installFakeAdapter(() => ({
      status: 422,
      data: {
        type: "/problems/validation",
        title: "The request is not valid",
        status: 422,
        errors: [
          {
            pointer: "/invitations/0/workspace_ids/0",
            detail: "Waiting.",
            code: "invitation_waiting",
          },
        ],
      },
    }));
    await expect(
      invitationsService.send(ORGANISATION, invitationsSendRequest, {
        idempotencyKey: "key-2",
        ifMatch: null,
      }),
    ).rejects.toMatchObject({
      codes: { "invitations.0.workspace_ids.0": ["invitation_waiting"] },
    });
  });
});
// Tests of the live invitations service: its paths and headers, the contract check on answers, and a refused row's code.
