import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];

const ssoRead = {
  enabled: false,
  protocol: "oidc",
  provider_url: null,
  client_id: null,
  secret_set: false,
  redirect_url: "https://auth.cellscribe.example/realms/cellscribe/broker/sample-telecom/endpoint",
  domains: [],
  mappings: [],
  role_options: [],
  workspace_options: [],
  last_test: null,
  version: 1,
} satisfies Schemas["SsoSettings"];

const replayedKey = {
  key: {
    id: "019a9a20-1a2b-7c3d-8e4f-5a6b7c8d9e02",
    name: "Operations agent platform",
    scopes: [{ scope: "issues:read", label: "Read issues" }],
    expires_at: "2027-02-20T00:00:00Z",
    state: "active",
    created_by: null,
    created_at: "2026-11-20T05:40:00Z",
    allowed_actions: ["revoke"],
    withheld_actions: [],
  },
  secret: null,
} satisfies Schemas["ApiKeyCreated"];

const notCounted = {
  workspace_id: "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35",
  workspace_name: "South region",
  active_cells: null,
  reports: 21,
  model_tokens: null,
  missing_reason: { code: "not_counted", text: "Not counted yet" },
} satisfies Schemas["UsageRow"];

const failedTest = {
  id: "019a9a90-1a2b-7c3d-8e4f-5a6b7c8d9e03",
  point_id: null,
  test: "upload",
  value: null,
  unit: "Mbps",
  jitter_ms: null,
  at: "2026-11-17T07:20:00Z",
  lat: null,
  lon: null,
  failure: { code: "did_not_finish", text: "The test didn't finish" },
} satisfies Schemas["SessionResult"];

type SsoHeaders = operations["saveSsoSettings"]["parameters"]["header"];
type AssignHeaders = operations["assignVisit"]["parameters"]["header"];
type EnrolHeaders = operations["enrolDevice"]["parameters"]["header"];

const ssoHeaders: SsoHeaders = { "If-Match": '"4"', "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a51" };
const assignHeaders: AssignHeaders = { "If-Match": '"2"', "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a52" };
const enrolHeaders: EnrolHeaders = { "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a53", "X-App-Version": "1.2.0" };

describe("the generated shapes of J5, J15 to J19, K13 and K14", () => {
  it("never read a secret back: company sign-in shows only whether one is saved", () => {
    expect("client_secret" in ssoRead).toBe(false);
    expect(ssoRead.secret_set).toBe(false);
  });

  it("answer a replayed key creation with no key value", () => {
    expect(replayedKey.secret).toBeNull();
    expect(replayedKey.key.scopes[0]?.scope).toBe("issues:read");
  });

  it("keep missing figures null with a reason, never 0", () => {
    expect(notCounted.active_cells).toBeNull();
    expect(notCounted.missing_reason.code).toBe("not_counted");
    expect(failedTest.value).toBeNull();
    expect(failedTest.failure.code).toBe("did_not_finish");
  });

  it("take If-Match on the sign-in save and the assignment, and the app version on enrolment", () => {
    expect(ssoHeaders["If-Match"]).toBe('"4"');
    expect(assignHeaders["If-Match"]).toBe('"2"');
    expect(enrolHeaders["X-App-Version"]).toBe("1.2.0");
  });
});
// Tests that the generated J5, J15 to J19, K13 and K14 types keep secrets write-only and missing values null.
