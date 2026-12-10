import type {
  ApiKey,
  ApiKeyScope,
  ApiKeyScopeList,
} from "../schemas/api-keys-schema";

export const scopeChoices: ApiKeyScopeList = {
  data: [
    { scope: "issues:read", label: "Read issues" },
    { scope: "tickets:write", label: "Write tickets" },
    { scope: "mcp:read", label: "Read through MCP" },
  ],
  max_expiry_days: 365,
};

const [readIssues, writeTickets, readMcp] = scopeChoices.data as [
  ApiKeyScope,
  ApiKeyScope,
  ApiKeyScope,
];

export const keyAuthor = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};

function key(base: Partial<ApiKey> & Pick<ApiKey, "id" | "name">): ApiKey {
  return {
    scopes: [readIssues],
    expires_at: "2027-02-20T20:59:00Z",
    state: "active",
    created_by: keyAuthor,
    created_at: "2026-11-18T07:20:00Z",
    allowed_actions: ["revoke"],
    withheld_actions: [],
    ...base,
  };
}

export const apiKeysSample: ApiKey[] = [
  key({
    id: "019a8d20-0000-7000-8000-000000000001",
    name: "Operations agent platform",
    scopes: [readIssues, writeTickets, readMcp],
  }),
  key({
    id: "019a8d20-0000-7000-8000-000000000002",
    name: "Reporting notebook",
    scopes: [readIssues],
    expires_at: "2027-05-01T20:59:00Z",
    created_at: "2026-11-02T09:10:00Z",
  }),
];

export const apiKeysEmpty: ApiKey[] = [];

export const apiKeysExpired: ApiKey[] = [
  key({
    id: "019a8d20-0000-7000-8000-000000000003",
    name: "Old pilot key",
    scopes: [readMcp],
    expires_at: "2026-11-03T20:59:00Z",
    state: "expired",
    created_at: "2026-08-03T09:10:00Z",
  }),
  ...apiKeysSample,
];

export const apiKeysLong: ApiKey[] = Array.from({ length: 60 }, (_, index) =>
  key({
    id: `019a8d20-0000-7000-8000-${String(index + 100).padStart(12, "0")}`,
    name: `Agent platform key ${String(index + 1).padStart(2, "0")}`,
    scopes: [[readIssues], [readIssues, writeTickets], [readMcp]][
      index % 3
    ] as ApiKeyScope[],
    created_at: new Date(
      Date.UTC(2026, 10, 18 - (index % 17), 7, 20),
    ).toISOString(),
  }),
);

export const newKeyOnce = "demo-key-not-a-real-credential-7f3a9c2e1b8d4a65";
// Mock only: J15's scope choices, the sample keys, none, an expired one, 60 keys, and the one fake value shown once.
