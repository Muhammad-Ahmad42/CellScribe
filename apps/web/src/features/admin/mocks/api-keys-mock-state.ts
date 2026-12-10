import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  ApiKey,
  ApiKeyCreate,
  ApiKeyCreated,
  ApiKeyPage,
  ApiKeyScopeList,
} from "../schemas/api-keys-schema";
import {
  apiKeysEmpty,
  apiKeysExpired,
  apiKeysLong,
  apiKeysSample,
  keyAuthor,
  newKeyOnce,
  scopeChoices,
} from "./api-keys.fixtures";
import { canManageKeys, integrationProblems } from "./integrations-mock-access";
import {
  API_KEY_WRITE_FAILURES,
  INTEGRATIONS_SHAPES,
} from "./integrations-variants";

export const API_KEYS_SOURCE = "admin";

const idempotency = createMockIdempotency<ApiKeyCreated>();
const saved = new Map<string, ApiKey[]>();
let made = 0;

const variant = () => variantFor(API_KEYS_SOURCE) ?? "";
const shape = () =>
  INTEGRATIONS_SHAPES[variant() as keyof typeof INTEGRATIONS_SHAPES];

function stored(workspaceId: string): ApiKey[] {
  const held = saved.get(workspaceId);
  if (held) return held;
  if (scenarioFor(API_KEYS_SOURCE) === "empty") {
    return structuredClone(apiKeysEmpty);
  }
  const starts = {
    keysLong: apiKeysLong,
    keysExpired: apiKeysExpired,
  } as const;
  const chosen = starts[shape() as keyof typeof starts] ?? apiKeysSample;
  return structuredClone(chosen);
}

function guardRead(): void {
  if (shape() === "keysError") {
    throw structuredClone(integrationProblems.unavailable);
  }
  if (!canManageKeys()) throw structuredClone(integrationProblems.forbidden);
}

export function mockApiKeys(
  workspaceId: string,
  limit: number,
  cursor: string | null,
): ApiKeyPage {
  guardRead();
  const start = cursor ? Number(cursor) : 0;
  const rows = stored(workspaceId);
  const end = start + limit;
  return {
    data: rows.slice(start, end),
    next_cursor: end < rows.length ? String(end) : null,
    allowed_actions: ["create"],
    withheld_actions: [],
  };
}

export function mockScopes(): ApiKeyScopeList {
  guardRead();
  return structuredClone(scopeChoices);
}

function guardWrite(revoking: boolean): void {
  const failure =
    API_KEY_WRITE_FAILURES[variant() as keyof typeof API_KEY_WRITE_FAILURES];
  if (failure && (failure === "gone") === revoking) {
    throw structuredClone(integrationProblems[failure]);
  }
  if (!canManageKeys()) throw structuredClone(integrationProblems.forbidden);
}

export function createMock(
  workspaceId: string,
  body: ApiKeyCreate,
  key: string,
): ApiKeyCreated {
  let fresh = false;
  const kept = idempotency.run(key, body, () => {
    guardWrite(false);
    fresh = true;
    made += 1;
    const row: ApiKey = {
      id: `019a8d20-0000-7000-8000-${String(made + 1000).padStart(12, "0")}`,
      name: body.name,
      scopes: scopeChoices.data.filter((each) =>
        body.scopes.includes(each.scope),
      ),
      expires_at: `${body.expires_on}T20:59:00Z`,
      state: "active",
      created_by: keyAuthor,
      created_at: new Date().toISOString(),
      allowed_actions: ["revoke"],
      withheld_actions: [],
    };
    saved.set(workspaceId, [row, ...stored(workspaceId)]);
    return { key: row, secret: null };
  });
  const replayed = shape() === "keysReplayed";
  return { key: kept.key, secret: fresh && !replayed ? newKeyOnce : null };
}

export function revokeMock(workspaceId: string, keyId: string): void {
  guardWrite(true);
  const rows = stored(workspaceId);
  if (!rows.some((each) => each.id === keyId)) {
    throw structuredClone(integrationProblems.gone);
  }
  saved.set(
    workspaceId,
    rows.filter((each) => each.id !== keyId),
  );
}

export function resetMockApiKeys(): void {
  idempotency.reset();
  saved.clear();
  made = 0;
}
// Mock only: J15's keys per workspace in memory, paged by offset, the value handed out once, and forced failures.
