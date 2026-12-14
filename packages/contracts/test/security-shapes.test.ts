import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  type components,
  mfaRequiredProblemMax_age_minutesValues,
  mfaRequiredProblemTypeValues,
  type operations,
} from "../generated/schema.ts";

type Schemas = components["schemas"];
type Body<Name extends keyof operations, Status extends keyof operations[Name]["responses"]> =
  operations[Name]["responses"][Status] extends { content: { "application/problem+json": infer Problem } } ? Problem : never;

type FreshCheck<Name extends keyof operations> =
  operations[Name]["responses"] extends { 403: components["responses"]["MfaRequired"] } ? true : false;

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

const freshCheck = {
  addMembership: true,
  changeMembershipRole: true,
  endMembership: true,
  assignWorkspaceAdmin: true,
  grantSupportAccess: true,
  extendSupportGrant: true,
  updateAgentSettings: true,
  saveSsoSettings: true,
  createApiKey: true,
  connectIntegration: true,
  sendInvitations: true,
  resendInvitation: true,
  withdrawInvitation: true,
  deactivateUser: true,
  reactivateUser: true,
  getAgentSettings: false,
  listSupportGrants: false,
  endSupportGrant: false,
  listOrganisationUsers: false,
  listOrganisationInvitations: false,
  listApiKeys: false,
  testIntegration: false,
} as const satisfies { [Name in keyof operations]?: FreshCheck<Name> };

const roleChange = {
  type: "/problems/mfa-required",
  title: "A fresh two-step check is needed",
  status: 403,
  trace_id: "6f8b0d2e4a6c4b8d0f2a4c6e8b0d2f3a",
  max_age_minutes: 10,
} satisfies Body<"changeMembershipRole", 403>;

const extend = { ...roleChange, max_age_minutes: 5 } satisfies Body<"extendSupportGrant", 403>;

const forbidden = {
  type: "/problems/forbidden",
  title: "Not allowed",
  status: 403,
  required_roles: ["Organisation admin"],
} satisfies Schemas["MfaRequiredProblem"];

const ownAccount = {
  type: "/problems/own-account",
  title: "Your own account",
  status: 409,
  detail: "You can't deactivate your own account.",
} satisfies Body<"deactivateUser", 409>;

function openapiText(file: string): string {
  return readFileSync(new URL(`../openapi/${file}.yaml`, import.meta.url), "utf8");
}

function logoPattern(file: string): RegExp {
  const source = /^ +logo_url:\n(?: {6,}.*\n)*? +pattern: '(.*)'$/m.exec(openapiText(`schemas/${file}`))?.[1];
  expect(source).toBeDefined();
  return new RegExp(source ?? "", "u");
}

describe("the batch 3.6 security fixes (S1 to S5) and batch 3.8's fresh checks (S3)", () => {
  it("type the fresh check's 403 with its window, beside the shared forbidden (S1 to S3)", () => {
    expect(mfaRequiredProblemTypeValues).toEqual(["/problems/mfa-required", "/problems/forbidden"]);
    expect(mfaRequiredProblemMax_age_minutesValues).toEqual([5, 10]);
    expect([roleChange.max_age_minutes, extend.max_age_minutes]).toEqual([10, 5]);
    expect(forbidden.required_roles).toEqual(["Organisation admin"]);
  });

  it("answer MfaRequired on each write that ADR 0010 holds to a fresh check, and only there", () => {
    const answering = Object.entries(freshCheck).filter(([, fresh]) => fresh).map(([name]) => name);
    expect(answering).toHaveLength(15);
    expect(answering).not.toContain("endSupportGrant");
  });

  it("hold every write under users.manage to the 10-minute check (B167 AD-1, AD-3)", () => {
    const people = { ...roleChange } satisfies Body<"deactivateUser", 403>;
    const invite = { ...roleChange } satisfies Body<"sendInvitations", 403>;
    const reissue = { ...roleChange } satisfies Body<"resendInvitation", 403>;
    const withdraw = { ...roleChange } satisfies Body<"withdrawInvitation", 403>;
    const restore = { ...roleChange } satisfies Body<"reactivateUser", 403>;
    const windows = [people, invite, reissue, withdraw, restore].map(({ max_age_minutes }) => max_age_minutes);
    expect(windows).toEqual([10, 10, 10, 10, 10]);
    expect([freshCheck.sendInvitations, freshCheck.deactivateUser, freshCheck.listOrganisationUsers]).toEqual([true, true, false]);
  });

  it("hold creating an integration key and connecting an integration to the 10-minute check (3.8 S3)", () => {
    const keys = { ...roleChange } satisfies Body<"createApiKey", 403>;
    const connect = { ...roleChange } satisfies Body<"connectIntegration", 403>;
    expect([keys.max_age_minutes, connect.max_age_minutes]).toEqual([10, 10]);
    expect([freshCheck.createApiKey, freshCheck.connectIntegration]).toEqual([true, true]);
  });

  it("hold both logo paths to the workspace's own logo (S4)", () => {
    for (const pattern of [logoPattern("branding"), logoPattern("report-read")]) {
      const own = [`/v1/workspaces/${NORTH}/branding/logo?version=4`, `/v1/workspaces/${NORTH}/branding/logo`];
      const elsewhere = ["//evil.example/x.png", "/\\evil.example/x.png", "https://evil.example/v1/workspaces/a/branding/logo",
        "data:image/svg+xml,%3Csvg%3E", "blob:https://cellscribe.example/1", `/v1/workspaces/${NORTH}/branding/logo?version=4&x=1`,
        "/v1/workspaces/a/b/branding/logo", `/v1/workspaces/${NORTH}/branding/logo?version=`];
      expect(own.filter((value) => !pattern.test(value))).toEqual([]);
      expect(elsewhere.filter((value) => pattern.test(value))).toEqual([]);
    }
  });

  it("name each refusal of a deactivation with its own type (S5)", () => {
    const block = /^DeactivateRefused:\n(?: .*\n)+/m.exec(openapiText("responses-access"))?.[0] ?? "";
    const types = ["already-deactivated", "own-account", "organisation-admin"];
    expect(types.filter((type) => !block.includes(`type: /problems/${type}\n`))).toEqual([]);
    expect(ownAccount.status).toBe(409);
  });
});
// Tests the security fixes of batches 3.6 and 3.8: the fresh two-step check's 403, the logo path pattern and the deactivate refusals.
