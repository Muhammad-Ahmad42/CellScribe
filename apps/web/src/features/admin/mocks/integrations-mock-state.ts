import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  Integration,
  IntegrationCreate,
  IntegrationList,
} from "../schemas/integrations-schema";
import {
  integrationsEmpty,
  integrationsNeedsAttention,
  integrationsSample,
  integrationTestFailure,
  kindOptions,
} from "./integrations.fixtures";
import {
  canManageIntegrations,
  integrationProblems,
  withheld,
} from "./integrations-mock-access";
import {
  INTEGRATION_WRITE_FAILURES,
  INTEGRATIONS_SHAPES,
} from "./integrations-variants";

export const INTEGRATIONS_SOURCE = "admin";

const idempotency = createMockIdempotency<Integration>();
const saved = new Map<string, Integration[]>();
let made = 0;

const variant = () => variantFor(INTEGRATIONS_SOURCE) ?? "";
const shape = () =>
  INTEGRATIONS_SHAPES[variant() as keyof typeof INTEGRATIONS_SHAPES];

function stored(workspaceId: string): Integration[] {
  const held = saved.get(workspaceId);
  if (held) return held;
  if (scenarioFor(INTEGRATIONS_SOURCE) === "empty") {
    return structuredClone(integrationsEmpty);
  }
  const start =
    shape() === "needsAttention"
      ? integrationsNeedsAttention
      : integrationsSample;
  return structuredClone(start);
}

function asRole(row: Integration): Integration {
  if (canManageIntegrations()) return row;
  return { ...row, allowed_actions: [], withheld_actions: withheld("test") };
}

export function mockIntegrations(workspaceId: string): IntegrationList {
  if (shape() === "listError")
    throw structuredClone(integrationProblems.unavailable);
  const can = canManageIntegrations();
  return {
    data: stored(workspaceId).map(asRole),
    kind_options: structuredClone(kindOptions),
    allowed_actions: can ? ["connect"] : [],
    withheld_actions: can ? [] : withheld("connect"),
  };
}

function guard(): void {
  const failure =
    INTEGRATION_WRITE_FAILURES[
      variant() as keyof typeof INTEGRATION_WRITE_FAILURES
    ];
  if (failure) throw structuredClone(integrationProblems[failure]);
  if (!canManageIntegrations()) {
    throw structuredClone(integrationProblems.forbidden);
  }
}

function put(workspaceId: string, row: Integration): Integration {
  const rows = stored(workspaceId);
  const at = rows.findIndex((each) => each.id === row.id);
  if (at >= 0) rows[at] = row;
  else rows.push(row);
  saved.set(workspaceId, rows);
  return asRole(row);
}

export function connectMock(
  workspaceId: string,
  body: IntegrationCreate,
  key: string,
): Integration {
  return idempotency.run(key, body, () => {
    guard();
    made += 1;
    const option = kindOptions.find((each) => each.kind === body.kind);
    return put(workspaceId, {
      id: `019a8c10-0000-7000-8000-${String(made + 1000).padStart(12, "0")}`,
      kind: body.kind,
      category: option?.category ?? "ticketing",
      name: body.name,
      status: "not_tested",
      last_tested_at: null,
      last_failure: null,
      secret_set: body.secret !== null,
      allowed_actions: ["test"],
      withheld_actions: [],
    });
  });
}

export function testMock(workspaceId: string, id: string): Integration {
  guard();
  const row = stored(workspaceId).find((each) => each.id === id);
  if (!row) throw structuredClone(integrationProblems.gone);
  const at = new Date().toISOString();
  const failed = shape() === "testFailed";
  return put(workspaceId, {
    ...row,
    status: failed ? "needs_attention" : "connected",
    last_tested_at: at,
    last_failure: failed
      ? `${row.name} didn't answer. ${integrationTestFailure}`
      : null,
  });
}

export function resetMockIntegrations(): void {
  idempotency.reset();
  saved.clear();
  made = 0;
}
// Mock only: J15's connections per workspace in memory, the variant's start, keys replayed, tests answered and forced failures.
