import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  fieldErrorCodeValues,
  liveEventTypeValues,
  notificationKindValues,
  withheldActionCodeValues,
  type components,
  type operations,
} from "../generated/schema.ts";

type Schemas = components["schemas"];

const openapi = new URL("../openapi/", import.meta.url);
const read = (name: string) => readFileSync(new URL(name, openapi), "utf8");
const flat = (name: string) => read(name).replace(/\s+/g, " ");

const agentRun = { type: "agent_run.updated", resource_type: "agent_run", resource_id: "019a8d28-9c0d-7e1f-8a2b-3c4d5e6f7a01", version: null } satisfies Schemas["LiveEvent"];
const replySent = { type: "reply.sent", resource_type: "reply", resource_id: "019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04", version: "3" } satisfies Schemas["LiveEvent"];
const careAgent = { assigned_only: true } satisfies Pick<Schemas["MeWorkspace"], "assigned_only">;
const orgInvitation = { inviter_name: null, organisation_name: "Sample Telecom", workspace_name: null, role: null, email: "layla.haddad@example.com", account_exists: false } satisfies Schemas["InvitationPreview"];
const orgJoined = { joined: "organisation", organisation_id: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92", workspace_id: null } satisfies Schemas["InvitationAccepted"];
const grant = { workspace_id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10", organisation_id: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92", workspace_name: "North region", ends_at: "2026-11-19T05:10:00Z" } satisfies Schemas["MeSupportGrant"];
const assigned = { kind: "admin_assigned", params: { person_name: "Layla Haddad", workspace_name: "North region" } } satisfies Pick<Schemas["NotificationAdminAssigned"], "kind" | "params">;
const lastAdmin: operations["deactivateUser"]["responses"][409]["content"]["application/problem+json"] = {
  type: "/problems/last-workspace-admin",
  title: "The workspace needs an admin",
  status: 409,
};
const tooManyTries: operations["createWorkspace"]["responses"][429]["headers"]["Retry-After"] = 600;
const scannerDown: operations["uploadBrandingLogo"]["responses"][503]["headers"]["Retry-After"] = 60;

describe("batch 5.6 contract: delivery", () => {
  it("writes report.downloaded on a download, and names the delivery stage as E-A4's send", () => {
    expect(flat("paths/report-file.yaml")).toMatch(/writes the audit event `report\.downloaded`/);
    expect(read("schemas/report-failure.yaml")).toMatch(/enum: \[build, delivery\]/);
  });

  it("makes the J11 and J14 fields required (B81, P237)", () => {
    expect(flat("schemas/recipient-list-page.yaml")).toMatch(/required: \[data, next_cursor, total, withheld_actions\]/);
    expect(flat("schemas/recipient-list-page.yaml")).toMatch(/required: \[id, name, audience, status, member_count, used_by, pending_change, last_change, version, allowed_actions, withheld_actions\]/);
    expect(flat("schemas/audit-entry-page.yaml")).toMatch(/- data - total - next_cursor - actor_label/);
    expect(flat("schemas/audit-entry-page.yaml")).toMatch(/- id - at - label - seq - actor - kind - target/);
  });
});

describe("batch 5.7 contract: the email agent", () => {
  it("adds agent_run.updated and reply.sent as live events", () => {
    expect(liveEventTypeValues).toEqual(expect.arrayContaining([agentRun.type, replySent.type]));
    expect(agentRun.version).toBeNull();
  });

  it("lets a complaint reply be edited with complaints.reply, and lists the three new detail codes", () => {
    expect(flat("paths/reply.yaml")).toMatch(/`replies\.edit`, or `complaints\.reply` on a complaint reply assigned to the caller/);
    expect(flat("schemas/email-state-detail.yaml")).toMatch(/- approval_expired - low_confidence - no_answer - loop_guard - null/);
  });

  it("carries the inside domains and the three refusals on the agent settings", () => {
    expect(flat("schemas/agent-settings.yaml")).toMatch(/required: \[autonomy, confidence_floor_pct, release_rules, kpi_report_list, list_options, inside_domains,/);
    expect(read("schemas/agent-settings-update.yaml")).toMatch(/inside_domains:/);
    const refused = read("responses-email-agent.yaml").split("\nAgentSettingsRefused:")[1] ?? "";
    for (const pointer of ["/release_rules/0/reviewer_first", "/autonomy", "/kpi_report_list_id"]) expect(refused).toContain(`pointer: ${pointer}`);
  });

  it("marks a care agent on /v1/me and sends no scope on the sent replies page", () => {
    expect(careAgent.assigned_only).toBe(true);
    expect(flat("schemas/me-workspace.yaml")).toMatch(/- assigned_only - flags - start_route/);
    expect(read("schemas/sent-reply-page.yaml")).not.toMatch(/^ +scope:/m);
  });

  it("says mail bodies are text, the hosted mailbox cannot carry 25 or 50 MB, and the file rules need all three types", () => {
    expect(flat("schemas/email.yaml")).toMatch(/`format` is always `text`/);
    expect(flat("paths/email.yaml")).not.toMatch(/care agent reads only their assigned/);
    expect(flat("schemas/file-rules.yaml")).toMatch(/about 19\.6 MB of attachment/);
    expect(flat("schemas/file-rules-update.yaml")).toMatch(/minItems: 3 maxItems: 3/);
    expect(withheldActionCodeValues).toContain("sender_address_too_long");
  });

  it("lists the email agent's audit action names once", () => {
    expect(flat("paths/audit.yaml")).toMatch(/audit action names, listed once.+`agent_run\.rerun`.+`model\.called`/);
  });
});

describe("batch 5.8 contract: administration", () => {
  it("adds support_grants to /v1/me and the notice kind admin_assigned, which J2 does not list", () => {
    expect(grant.ends_at).toMatch(/Z$/);
    expect(flat("schemas/me.yaml")).toMatch(/- workspaces - support_grants/);
    expect(notificationKindValues).toContain(assigned.kind);
    expect(read("schemas/notification-preference-kind.yaml")).not.toContain("admin_assigned");
  });

  it("tells an organisation-admin invitation from a workspace one, and what accepting joined", () => {
    expect([orgInvitation.workspace_name, orgInvitation.role, orgInvitation.inviter_name]).toEqual([null, null, null]);
    expect(orgJoined.workspace_id).toBeNull();
    expect(read("responses-invitations.yaml")).toMatch(/invitation-email-mismatch[\s\S]+email-not-verified/);
  });

  it("refuses names, a mailbox's double separators and its reserved list, and limits tries with a 429", () => {
    expect(fieldErrorCodeValues).toEqual(expect.arrayContaining(["name_not_allowed", "reserved_name"]));
    expect(read("schemas/workspace-create.yaml")).toContain("pattern: '^[a-z0-9]+(?:[.-][a-z0-9]+)*$'");
    expect(read("schemas/workspace-created.yaml")).not.toMatch(/random part is open|Whether it\s+carries a random part/);
    expect(tooManyTries).toBe(600);
    expect(read("paths/organisation-workspaces.yaml")).toContain("WorkspaceTriesLimited");
  });

  it("holds the logo to 2,000,000 bytes, refuses it with 413, 415, 422 and 503, and keeps old versions", () => {
    expect(read("schemas/branding.yaml")).toContain("maximum: 2000000");
    const logo = read("paths/branding-logo.yaml");
    for (const code of ['"413"', '"415"', '"422": { $ref: ../responses-branding.yaml#/LogoRefused }', '"503"']) expect(logo).toContain(code);
    expect(scannerDown).toBe(60);
    expect(flat("paths/branding-logo.yaml")).toMatch(/an old version keeps being served/);
  });

  it("refuses the last workspace admin, names the audit events as the definers write them, and keeps retiring on one version", () => {
    expect(lastAdmin.status).toBe(409);
    for (const name of ["person.deactivated", "person.reactivated", "invitation.created", "invitation.reissued", "membership.admin_assigned"]) {
      expect(["paths/organisation-user-deactivate.yaml", "paths/organisation-user-reactivate.yaml", "paths/organisation-invitations.yaml", "paths/organisation-invitation-resend.yaml", "paths/organisation-workspace-admins.yaml"].some((file) => read(file).includes(`\`${name}\``))).toBe(true);
    }
    expect(flat("paths/library-action-retire.yaml")).toMatch(/Retiring does not move the version/);
  });

  it("gives an ended membership its row back and keys a person's own requests to the person", () => {
    expect(flat("schemas/membership.yaml")).toMatch(/one per workspace and person, kept when the person comes back/);
    expect(flat("parameters.yaml")).toMatch(/belongs to the person alone/);
  });
});
// Tests the contract changes of batches 5.6, 5.7 and 5.8: delivery, the email agent and administration.
