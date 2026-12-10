import { beforeEach, describe, expect, it } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  resetMockInvitations,
  invitationsService,
} from "./invitations-service.mock";
import { setInviteControls } from "../mocks/invitations-test-kit";
import { invitationsSendRequest } from "../mocks/invitations.fixtures";

const ORGANISATION = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";
const key = (name: string) => ({ idempotencyKey: name, ifMatch: null });

describe("invitations service (mock)", () => {
  beforeEach(() => {
    setInviteControls();
    resetMockInvitations();
  });

  it("pages the long list by cursor, 50 at a time", async () => {
    setMockControls({ variants: { admin: "long" } });
    const first = await invitationsService.list(NORTH.id, {
      limit: 50,
      cursor: null,
    });
    expect(first.data).toHaveLength(50);
    const second = await invitationsService.list(NORTH.id, {
      limit: 50,
      cursor: first.next_cursor,
    });
    expect(second.data).toHaveLength(10);
    expect(second.next_cursor).toBeNull();
  });

  it("creates one invitation per person and workspace, newest first", async () => {
    const sent = await invitationsService.send(
      ORGANISATION,
      invitationsSendRequest,
      key("one"),
    );
    expect(sent.data.map(({ workspace_id }) => workspace_id)).toEqual([
      NORTH.id,
      NORTH.id,
      SOUTH.id,
    ]);
    const list = await invitationsService.list(NORTH.id, {
      limit: 50,
      cursor: null,
    });
    expect(list.data[0]?.email).toBe("hina.example@example.com");
    expect(list.data).toHaveLength(5);
  });

  it("answers a replay of its key with the first answer", async () => {
    const first = await invitationsService.send(
      ORGANISATION,
      invitationsSendRequest,
      key("same"),
    );
    const again = await invitationsService.send(
      ORGANISATION,
      invitationsSendRequest,
      key("same"),
    );
    expect(again).toEqual(first);
    const list = await invitationsService.list(NORTH.id, {
      limit: 50,
      cursor: null,
    });
    expect(list.data).toHaveLength(5);
  });

  it("refuses a waiting address and a member, creating nothing", async () => {
    const body = {
      invitations: [
        {
          email: "Sara.Nasser@example.com",
          role: "engineer",
          workspace_ids: [NORTH.id],
        },
        {
          email: "bilal.ahmed@example.com",
          role: "viewer",
          workspace_ids: [NORTH.id],
        },
        {
          email: "x@example.com",
          role: "field_engineer",
          workspace_ids: [NORTH.id],
        },
      ],
    };
    await expect(
      invitationsService.send(ORGANISATION, body, key("bad")),
    ).rejects.toMatchObject({
      status: 422,
      codes: {
        "invitations.0.workspace_ids.0": ["invitation_waiting"],
        "invitations.1.workspace_ids.0": ["already_member"],
        "invitations.2.role": ["role_not_offered"],
      },
    });
    const list = await invitationsService.list(NORTH.id, {
      limit: 50,
      cursor: null,
    });
    expect(list.data).toHaveLength(3);
  });

  it("follows the scenarios: empty, forbidden, and the options alone failing", async () => {
    setMockControls({ scenario: "empty" });
    const empty = await invitationsService.list(NORTH.id, {
      limit: 50,
      cursor: null,
    });
    expect(empty.data).toEqual([]);
    setMockControls({ scenario: "no_permission" });
    await expect(
      invitationsService.list(NORTH.id, { limit: 50, cursor: null }),
    ).rejects.toMatchObject({ kind: "permission" });
    setMockControls({ scenario: "partial" });
    await expect(
      invitationsService.getOptions(ORGANISATION),
    ).rejects.toMatchObject({ kind: "unavailable" });
    await expect(
      invitationsService.list(NORTH.id, { limit: 50, cursor: null }),
    ).resolves.toBeDefined();
  });

  it("withholds Back to setup from someone without settings.manage", async () => {
    setMockControls({ rolePreset: "org_admin_no_membership" });
    const page = await invitationsService.list(NORTH.id, {
      limit: 50,
      cursor: null,
    });
    expect(page.withheld_actions[0]).toMatchObject({
      action: "open_setup",
      required_roles: ["Workspace admin"],
    });
  });
});
// Tests of the mock invitations service: paging, creation and its order, an Idempotency-Key replay, row checks and the scenarios.
