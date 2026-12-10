import { type AppError, appError } from "@/lib/errors";
import { MFA_REQUIRED } from "@/lib/errors/fresh-check";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type { SsoSettings, SsoTest } from "../schemas/sso-schema";

const TRACE = "5a7c9e1b3d4f4a6c8e0b2d4f6a8c1e3b";

const REDIRECT =
  "https://auth.cellscribe.example/realms/cellscribe/broker/sample-telecom/endpoint";

const SOUTH_REGION = {
  id: "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35",
  name: "South region",
};
const NORTH_REGION = { id: NORTH.id, name: NORTH.name };

const passed: SsoTest = {
  result: "passed",
  tested_at: "2026-11-20T03:02:00Z",
  reason: null,
  group_count: 6,
};

const failed: SsoTest = {
  result: "failed",
  tested_at: "2026-11-20T03:02:00Z",
  reason: "The directory refused the client ID.",
  group_count: null,
};

const configured: SsoSettings = {
  enabled: true,
  protocol: "oidc",
  provider_url: "https://login.example.com/realms/ops",
  client_id: "cellscribe-sample-telecom",
  secret_set: true,
  redirect_url: REDIRECT,
  domains: ["sampletelecom.example"],
  mappings: [
    {
      group: "CellScribe-Engineers",
      role: { key: "engineer", label: "Engineer" },
      workspace: NORTH_REGION,
    },
    {
      group: "CellScribe-Managers",
      role: { key: "manager", label: "Manager" },
      workspace: NORTH_REGION,
    },
  ],
  role_options: [
    { key: "engineer", label: "Engineer" },
    { key: "manager", label: "Manager" },
    { key: "viewer", label: "Viewer" },
  ],
  workspace_options: [NORTH_REGION, SOUTH_REGION],
  last_test: passed,
  version: 4,
};

const notConfigured: SsoSettings = {
  enabled: false,
  protocol: "oidc",
  provider_url: null,
  client_id: null,
  secret_set: false,
  redirect_url: REDIRECT,
  domains: [],
  mappings: [],
  role_options: configured.role_options,
  workspace_options: [NORTH_REGION],
  last_test: null,
  version: 1,
};

export const ssoFixtures = {
  configured,
  notConfigured,
  lastTestFailed: { ...configured, last_test: failed } satisfies SsoSettings,
  testPassed: passed,
  testFailed: failed,
};

export const ssoProblems = {
  mfaRequired: appError("permission", {
    status: 403,
    type: MFA_REQUIRED,
    title: "A fresh two-step check is needed",
    traceId: TRACE,
  }),
  notTested: appError("conflict", {
    status: 409,
    type: "/problems/sso-not-tested",
    title: "Test these settings before you turn company sign-in on.",
    traceId: TRACE,
  }),
  changed: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "Someone else changed these settings.",
    traceId: TRACE,
  }),
  invalidAddress: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The settings were not accepted",
    traceId: TRACE,
    fields: { provider_url: ["The directory does not use this address."] },
  }),
} satisfies Record<string, AppError>;
// J5's fixtures (J5 §6): the configured OIDC settings with two mappings, none set up yet, a failed last test, and its problems.
