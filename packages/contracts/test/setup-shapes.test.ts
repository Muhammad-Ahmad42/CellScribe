import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];

const ORGANISATION = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";
const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

const provisioned = {
  id: ORGANISATION,
  name: "Sample Telecom",
  kind: null,
  country: null,
  version: 1,
  workspace_count: 0,
  mailbox_domain: "mail.cellscribe.example",
} satisfies Schemas["Organisation"];

const details = { kind: "operator", country: "SA" } satisfies Schemas["OrganisationUpdate"];

const createRequest = {
  name: "North region",
  operator_name: "Sample Telecom",
  region: "North",
  time_zone: "Asia/Riyadh",
  mailbox_local_part: "kpi-reports",
} satisfies Schemas["WorkspaceCreate"];

const created = {
  workspace: { id: NORTH },
  mailbox: { address: "kpi-reports@mail.cellscribe.example" },
} satisfies Schemas["WorkspaceCreated"];

const addressTaken = {
  type: "/problems/mailbox-address-taken",
  title: "Address in use",
  status: 409,
  errors: [{ pointer: "/mailbox_local_part", detail: "That address is taken. Try another." }],
} satisfies Schemas["Problem"];

const skippedLibrary = {
  key: "action_library",
  required: false,
  state: "skipped",
  done_at: null,
  skipped_by: "Layla Haddad",
  skipped_at: "2026-11-18T06:45:00Z",
  target: { nav_id: "settings.actionLibrary", params: { workspaceId: NORTH } },
  allowed_actions: ["unskip"],
  withheld_actions: [],
} satisfies Schemas["SetupStep"];

const waitingHealth = {
  key: "data_health",
  required: true,
  state: "waiting",
  done_at: null,
  skipped_by: null,
  skipped_at: null,
  target: null,
  allowed_actions: [],
  withheld_actions: [],
} satisfies Schemas["SetupStep"];

const inviteWithheld = {
  action: "open",
  code: "missing_capability",
  reason: "Organisation admins can do this step",
  required_roles: ["Organisation admin"],
} satisfies Schemas["WithheldAction"];

const daily = {
  name: "Daily KPI report",
  cadence: "daily",
  at_local: "07:00",
  weekday: null,
  month_day: null,
  recipient_list_name: "Optimisation team",
  formats: ["xlsx", "pdf"],
} satisfies Schemas["SetupSchedule"];

const running = {
  mailbox: {
    address: "kpi-reports@mail.cellscribe.example",
    state: "connected",
    last_received_at: "2026-11-18T05:38:00Z",
    disconnected_at: null,
  },
  schedules: [daily],
  first_report_at: "2026-11-19T04:00:00Z",
} satisfies Schemas["SetupRunning"];

const partlyRead = {
  steps: [waitingHealth, skippedLibrary],
  progress: { done: 2, total: 6 },
  required_done: false,
  running: { ...running, schedules: null, first_report_at: null },
  partial: ["invite_team", "schedules"],
  withheld_actions: [],
  version: 2,
} satisfies Schemas["Setup"];

type PatchOrganisation = operations["updateOrganisation"]["parameters"]["header"];
type PatchStep = operations["updateSetupStep"]["parameters"];

const ifMatch: PatchOrganisation = { "If-Match": '"1"' };
const stepPath: PatchStep["path"] = { ws: NORTH, stepKey: "action_library" };
const createHeaders: operations["createWorkspace"]["parameters"]["header"] = {
  "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b",
};

function patternOf(file: string, field: string): RegExp {
  const text = readFileSync(new URL(`../openapi/schemas/${file}.yaml`, import.meta.url), "utf8");
  const source = new RegExp(`^ +${field}:\\n(?: {6,}.*\\n)*? +pattern: '(.*)'$`, "m").exec(text)?.[1];
  expect(source).toBeDefined();
  return new RegExp(source ?? "", "u");
}

describe("the generated shapes of B1, B2, B3, B5 and B7", () => {
  it("leave an organisation's type and country null until B2 records them", () => {
    expect([provisioned.kind, provisioned.country]).toEqual([null, null]);
    expect(details.kind).toBe("operator");
    expect(ifMatch["If-Match"]).toBe('"1"');
  });

  it("type B3's request, its answer and the taken address on its field", () => {
    expect(created.mailbox.address).toBe(`${createRequest.mailbox_local_part}@${provisioned.mailbox_domain}`);
    expect(addressTaken.errors[0]?.pointer).toBe("/mailbox_local_part");
    expect(createHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("type a skipped step, a waiting one with no target and a reason a step can't open", () => {
    expect(skippedLibrary.allowed_actions).toEqual(["unskip"]);
    expect(waitingHealth.target).toBeNull();
    expect(inviteWithheld.required_roles).toEqual(["Organisation admin"]);
    expect(stepPath.stepKey).toBe("action_library");
  });

  it("keep a part that was not read null and named, never empty or 0", () => {
    expect(partlyRead.partial).toContain("schedules");
    expect(partlyRead.running.schedules).toBeNull();
    expect(partlyRead.running.first_report_at).toBeNull();
  });

  it("accept the mailbox parts P47 approves and refuse the rest", () => {
    const part = patternOf("workspace-create", "mailbox_local_part");
    expect(["kpi-reports", "a1b", "noc.kpi-2"].filter((value) => !part.test(value))).toEqual([]);
    expect(["KPI", "-kpi", "kpi.", "kpi_reports", "kpi reports", "kpi@x"].filter((value) => part.test(value))).toEqual([]);
  });

  it("refuse a name with spaces around it or a line break, and a time that is not HH:MM", () => {
    const name = patternOf("organisation-update", "name");
    expect(name.test("Sample Telecom")).toBe(true);
    expect([" Sample", "Sample ", "Sample\nTelecom", "  "].filter((value) => name.test(value))).toEqual([]);
    const time = patternOf("setup-schedule", "at_local");
    expect(["07:00", "23:59"].every((value) => time.test(value))).toBe(true);
    expect(["7:00", "24:00", "07:60"].filter((value) => time.test(value))).toEqual([]);
  });
});
// Tests that the generated B1 to B7 types accept the specs' fixture shapes, and the patterns of B2, B3 and B7.
