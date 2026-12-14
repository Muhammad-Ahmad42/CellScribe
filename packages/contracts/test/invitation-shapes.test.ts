import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { type components, fieldErrorCodeValues, type operations } from "../generated/schema.ts";

type Schemas = components["schemas"];

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const SOUTH = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";

const invitationNew = {
  inviter_name: "Layla Haddad",
  organisation_name: "Sample Telecom",
  workspace_name: "North region",
  role: "Engineer",
  email: "sara.nasser@example.com",
  account_exists: false,
} satisfies Schemas["InvitationPreview"];

const token = { token: "inv-new" } satisfies Schemas["InvitationToken"];

const accepted = { joined: "workspace", organisation_id: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92", workspace_id: NORTH } satisfies Schemas["InvitationAccepted"];

const waiting = {
  id: "019a8c61-2b3c-7d4e-8f50-61728394a5b6",
  workspace_id: NORTH,
  workspace_name: "North region",
  email: "sara.nasser@example.com",
  role: "Engineer",
  state: "waiting",
  created_at: "2026-11-18T05:40:00Z",
  expires_at: "2026-11-25T05:40:00Z",
  accepted_at: null,
  revoked_at: null,
} satisfies Schemas["Invitation"];

const page = {
  data: [waiting],
  next_cursor: null,
  withheld_actions: [
    {
      action: "open_setup",
      code: "missing_capability",
      reason: "Workspace admins can do this.",
      required_roles: ["Workspace admin"],
    },
  ],
} satisfies Schemas["WorkspaceInvitationPage"];

const sendRequest = {
  invitations: [
    { email: "hina.example@example.com", role: "engineer", workspace_ids: [NORTH] },
    { email: "zara.example@example.com", role: "viewer", workspace_ids: [NORTH, SOUTH] },
  ],
} satisfies Schemas["InvitationsSend"];

const rowErrors = {
  type: "/problems/validation",
  title: "The request is not valid",
  status: 422,
  errors: [
    {
      pointer: "/invitations/0/workspace_ids/0",
      detail: "An invitation to North region is already waiting for this address.",
      code: "invitation_waiting",
    },
    { pointer: "/invitations/1/email", detail: "must be an email address" },
  ],
} satisfies Schemas["Problem"];

const options = {
  workspaces: [
    {
      id: SOUTH,
      name: "South region",
      role_options: [{ key: "field_engineer", label: "Field engineer" }],
    },
  ],
} satisfies Schemas["MembershipOptions"];

type Responses<Name extends keyof operations> = keyof operations[Name]["responses"];

const previewAnswers: Record<Responses<"previewInvitation">, true> = {
  200: true, 403: true, 404: true, 409: true, 410: true, 422: true, 429: true, "5XX": true,
};
const acceptHeaders: operations["acceptInvitation"]["parameters"]["header"] = {
  "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b",
};
const sendHeaders: operations["sendInvitations"]["parameters"]["header"] = acceptHeaders;
const listQuery: operations["listWorkspaceInvitations"]["parameters"]["query"] = { limit: 50 };
const noKey: operations["previewInvitation"]["parameters"]["header"] = undefined;

function schemaText(name: string): string {
  return readFileSync(new URL(`../openapi/schemas/${name}.yaml`, import.meta.url), "utf8");
}

describe("the generated shapes of A2, B6 and O12", () => {
  it("type A2's preview, its token body and the workspace joined", () => {
    expect(invitationNew.account_exists).toBe(false);
    expect(Object.keys(token)).toEqual(["token"]);
    expect(accepted.workspace_id).toBe(NORTH);
  });

  it("answer the preview with no 401 and take no key, and the accept with one", () => {
    expect(Object.keys(previewAnswers)).not.toContain("401");
    expect(noKey).toBeUndefined();
    expect(acceptHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("type B6's row and page, with the reason a link is withheld", () => {
    expect(page.data[0]?.state).toBe("waiting");
    expect(page.withheld_actions[0]?.required_roles).toEqual(["Workspace admin"]);
    expect(listQuery.limit).toBe(50);
  });

  it("count one invitation per person and workspace (A2-Q5)", () => {
    const count = sendRequest.invitations.reduce((sum, row) => sum + row.workspace_ids.length, 0);
    expect(count).toBe(3);
    expect(sendHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("carry a refused row's code beside its pointer, and none where the detail is enough", () => {
    const codes = rowErrors.errors.map((error) => ("code" in error ? error.code : null));
    expect(codes).toEqual(["invitation_waiting", null]);
    expect(fieldErrorCodeValues).toContain("already_member");
  });

  it("type the options as keys with display text", () => {
    expect(options.workspaces[0]?.role_options[0]?.label).toBe("Field engineer");
  });

  it("bound a send to 20 people and an address to 254 characters (P105; O12 §6)", () => {
    expect(schemaText("invitations-send")).toMatch(/^ +maxItems: 20$/m);
    expect(schemaText("invitation-request")).toMatch(/^ +maxLength: 254$/m);
  });

  it("never return a token or its hash", () => {
    for (const name of ["invitation", "invitation-preview", "invitation-accepted", "workspace-invitation-page"]) {
      expect(schemaText(name)).not.toMatch(/^ +token\w*:/m);
    }
  });
});
// Tests that the generated A2, B6 and O12 types accept the specs' fixture shapes, and the bounds of a send.
