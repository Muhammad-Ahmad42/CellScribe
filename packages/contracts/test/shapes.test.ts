import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { components } from "../generated/schema.ts";

type Schemas = components["schemas"];

function startRoutePattern(): RegExp {
  const source = readFileSync(
    new URL("../openapi/schemas/me-workspace.yaml", import.meta.url),
    "utf8",
  );
  const quoted = /^\s+pattern: '(.*)'$/m.exec(source)?.[1];
  expect(quoted).toBeDefined();
  return new RegExp((quoted ?? "").replaceAll("''", "'"), "u");
}

const northRegion = {
  id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
  organisation_id: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92",
  name: "North region",
  time_zone: "Asia/Riyadh",
  role: "Manager",
  capabilities: ["approvals.read", "approvals.decide.reply"],
  assigned_only: false,
  flags: { web_workspace: false },
  start_route: "/w/019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
} satisfies Schemas["MeWorkspace"];

const me = {
  user: {
    id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
    display_name: "Muhammad Aziz",
    email: "muhammad.aziz@example.com",
    locale: "en",
  },
  organisations: [
    {
      id: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92",
      name: "Sample Telecom",
      is_admin: false,
      capabilities: [],
      flags: {},
    },
  ],
  workspaces: [northRegion],
  support_grants: [],
} satisfies Schemas["Me"];

const reset = {
  type: "reset",
  resource_type: null,
  resource_id: null,
  version: null,
} satisfies Schemas["LiveEvent"];

const forbidden = {
  type: "/problems/forbidden",
  title: "Not allowed",
  status: 403,
  trace_id: "4bf92f3577b34da6a3ce929d0e0e4736",
  required_roles: ["Reviewer", "Manager"],
} satisfies Schemas["Problem"];

const unknownKpi = {
  type: "/problems/unknown-kpi",
  title: "Unknown KPI",
  status: 422,
  errors: [{ pointer: "/kpis/0", detail: "unknown code" }],
} satisfies Schemas["Problem"];

const internal = {
  type: "/problems/internal",
  title: "Something went wrong",
  status: 500,
  trace_id: "4bf92f3577b34da6a3ce929d0e0e4736",
} satisfies components["responses"]["ServerError"]["content"]["application/problem+json"];

function serverErrorExample(name: string): string {
  const responses = readFileSync(new URL("../openapi/responses.yaml", import.meta.url), "utf8");
  const block = /^ServerError:\n(?: .*\n)+/m.exec(responses)?.[0] ?? "";
  return new RegExp(`^ {8}${name}:\\n(?: {10,}.*\\n)+`, "m").exec(block)?.[0] ?? "";
}

describe("the generated shapes", () => {
  it("type a /v1/me body with capabilities and a flags map", () => {
    const flags: Schemas["Flags"] = me.workspaces[0]?.flags ?? {};
    expect(flags["alarms"]).toBeUndefined();
    expect(me.workspaces[0]?.capabilities).toContain("approvals.read");
  });

  it("let a reset event carry no resource", () => {
    expect(reset.resource_id).toBeNull();
  });

  it("carry the trace ID and the required roles on a problem", () => {
    expect(forbidden.required_roles).toEqual(["Reviewer", "Manager"]);
  });

  it("give each bad input as a JSON Pointer and its detail, as RFC 9457 does", () => {
    const [first] = unknownKpi.errors;
    expect(first).toEqual({ pointer: "/kpis/0", detail: "unknown code" });
  });

  it("list both 5xx types on ServerError, the unexpected error with no detail (P279)", () => {
    const unexpected = serverErrorExample("internal");
    expect(unexpected).toContain(`type: ${internal.type}\n`);
    expect(unexpected).toContain(`title: ${internal.title}\n`);
    expect(unexpected).toContain(`status: ${String(internal.status)}\n`);
    expect(unexpected).not.toContain("detail:");
    expect(serverErrorExample("unavailable")).toContain("type: /problems/unavailable\n");
  });

  it("keep start_route a same-origin path", () => {
    const pattern = startRoutePattern();
    expect(pattern.test("/w/abc")).toBe(true);
    expect(pattern.test(northRegion.start_route)).toBe(true);
    expect(pattern.test("/\\evil.example")).toBe(false);
    expect(pattern.test("/\t/evil.example")).toBe(false);
    expect(pattern.test("//evil.example")).toBe(false);
  });

  it("type a count as a number", () => {
    const count: Schemas["Count"] = { count: 3 };
    expect(count.count).toBe(3);
  });
});
// Tests that the generated types accept the shapes the session, events and error fixtures will use, and the two 5xx types.
