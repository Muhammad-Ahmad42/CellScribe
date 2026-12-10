import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { buildMe } from "@/lib/session/mocks/build-me";
import { mockCreatedWorkspaces } from "@/lib/session/mocks/mock-created";

import {
  ORGANISATION_ID,
  setSetupControls,
  withVariant,
} from "../mocks/setup-test-kit";
import { workspaceCreateRequest } from "../mocks/workspace.fixtures";
import { organisationService } from "./organisation-service.mock";
import { workspaceService } from "./workspace-service.mock";

const options = (idempotencyKey: string, ifMatch: string | null = null) => ({
  idempotencyKey,
  ifMatch,
});

beforeEach(() => setSetupControls());
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("B2 organisation service, mock (B2 §6)", () => {
  it("B2 reads the provisioned organisation with no type and no country", async () => {
    const organisation =
      await organisationService.getOrganisation(ORGANISATION_ID);
    expect(organisation).toMatchObject({
      kind: null,
      country: null,
      version: 1,
    });
  });

  it("B2 saves with the current version and answers the next one", async () => {
    const saved = await organisationService.updateOrganisation(
      ORGANISATION_ID,
      { kind: "msp", country: "SA" },
      options("one", '"1"'),
    );
    expect(saved).toMatchObject({ kind: "msp", country: "SA", version: 2 });
    expect(
      (await organisationService.getOrganisation(ORGANISATION_ID)).version,
    ).toBe(2);
  });

  it("B2 refuses a stale If-Match with 412", async () => {
    await expect(
      organisationService.updateOrganisation(
        ORGANISATION_ID,
        { country: "SA" },
        options("one", '"7"'),
      ),
    ).rejects.toMatchObject({ kind: "conflict", status: 412 });
  });

  it("B2 refuses an organisation the person does not belong to with 404", async () => {
    await expect(
      organisationService.getOrganisation(
        "019a6e80-0000-7000-8000-000000000000",
      ),
    ).rejects.toMatchObject({ kind: "not_found" });
  });

  it("B2 answers 422 with the field the variant names", async () => {
    setSetupControls(withVariant("organisationInvalid"));
    await expect(
      organisationService.updateOrganisation(
        ORGANISATION_ID,
        { name: "A" },
        options("one", '"1"'),
      ),
    ).rejects.toMatchObject({
      status: 422,
      fields: { name: ["Use at least 2 characters"] },
    });
  });

  it("B2 fails under the error scenario and returns the provisioned one when empty", async () => {
    setSetupControls({ scenario: "error" });
    await expect(
      organisationService.getOrganisation(ORGANISATION_ID),
    ).rejects.toMatchObject({
      kind: "unavailable",
    });
    setSetupControls({ scenario: "empty" });
    expect(
      await organisationService.getOrganisation(ORGANISATION_ID),
    ).toMatchObject({
      kind: null,
    });
  });
});

describe("B3 workspace service, mock (B3 §6)", () => {
  it("B3 answers 403 without the capability, and 409 for an address already created", async () => {
    const body = workspaceCreateRequest;
    const send = (key: string) =>
      workspaceService.createWorkspace(ORGANISATION_ID, body, options(key));
    await send("first");
    await expect(send("second")).rejects.toMatchObject({ status: 409 });
    setMockControls({ rolePreset: "manager" });
    await expect(send("third")).rejects.toMatchObject({ status: 403 });
    await expect(
      organisationService.updateOrganisation(
        ORGANISATION_ID,
        { country: "SA" },
        options("save", '"1"'),
      ),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("B3 creates a workspace and its mailbox on the organisation's domain", async () => {
    const created = await workspaceService.createWorkspace(
      ORGANISATION_ID,
      workspaceCreateRequest,
      options("key-1"),
    );
    expect(created.mailbox.address).toBe("kpi-reports@mail.cellscribe.example");
    expect(mockCreatedWorkspaces().map(({ id }) => id)).toEqual([
      created.workspace.id,
    ]);
  });

  it("B3 answers a replay of the same key with the first answer, once", async () => {
    const first = await workspaceService.createWorkspace(
      ORGANISATION_ID,
      workspaceCreateRequest,
      options("key-1"),
    );
    const again = await workspaceService.createWorkspace(
      ORGANISATION_ID,
      workspaceCreateRequest,
      options("key-1"),
    );
    expect(again).toEqual(first);
    expect(mockCreatedWorkspaces()).toHaveLength(1);
  });

  it("B3 refuses the same key with another body with 422", async () => {
    await workspaceService.createWorkspace(
      ORGANISATION_ID,
      workspaceCreateRequest,
      options("key-1"),
    );
    await expect(
      workspaceService.createWorkspace(
        ORGANISATION_ID,
        { ...workspaceCreateRequest, region: "South" },
        options("key-1"),
      ),
    ).rejects.toMatchObject({ status: 422 });
  });

  it("B3 refuses a taken address with 409 on the mailbox field", async () => {
    setSetupControls(withVariant("mailboxTaken"));
    await expect(
      workspaceService.createWorkspace(
        ORGANISATION_ID,
        workspaceCreateRequest,
        options("key-1"),
      ),
    ).rejects.toMatchObject({
      status: 409,
      fields: { mailbox_local_part: ["That address is taken. Try another."] },
    });
  });

  it("B3 lists the new workspace in /v1/me for the admin, with its start route", async () => {
    const created = await workspaceService.createWorkspace(
      ORGANISATION_ID,
      workspaceCreateRequest,
      options("key-1"),
    );
    const me = buildMe({
      preset: "org_admin_no_membership",
      workspaceId: null,
      release: "v1",
    });
    expect(me.workspaces).toHaveLength(1);
    expect(me.workspaces[0]).toMatchObject({
      id: created.workspace.id,
      name: "North region",
      start_route: `/w/${created.workspace.id}`,
    });
    const organisation =
      await organisationService.getOrganisation(ORGANISATION_ID);
    expect(organisation.workspace_count).toBe(1);
  });
});
// The mock organisation and workspace services (B2 §6, B3 §6): versions and If-Match, idempotency keys, refusals, and /v1/me afterwards.
