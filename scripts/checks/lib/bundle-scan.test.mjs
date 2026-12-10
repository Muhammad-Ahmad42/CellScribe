import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { mockModules, modulesIn, normalise } from "./bundle-scan.mjs";

const SRC = "apps/web/src/";

test("reads client, server and index source maps as repository paths", () => {
  const root = mkdtempSync(join(tmpdir(), "cellscribe-scan-"));
  const server = join(root, "apps/web/.next/server/chunks/ssr");
  const client = join(root, "apps/web/.next/static/chunks");
  mkdirSync(server, { recursive: true });
  mkdirSync(client, { recursive: true });
  writeFileSync(join(server, "a.js.map"), JSON.stringify({ sources: ["../../../../src/lib/store/index.ts", "../../../../../../node_modules/x/y.js"] }));
  writeFileSync(join(client, "b.js.map"), JSON.stringify({ sources: ["turbopack:///[project]/apps/web/src/lib/session/services/session-service.mock.ts"] }));
  writeFileSync(join(client, "c.js.map"), JSON.stringify({ sections: [{ map: { sources: ["turbopack:///[project]/apps/web/src/dev/toolbar%20x.tsx"] } }] }));
  const modules = modulesIn(join(root, "apps/web/.next"), root);
  rmSync(root, { recursive: true, force: true });
  assert.deepEqual(modules, [
    "apps/web/src/dev/toolbar x.tsx",
    "apps/web/src/lib/session/services/session-service.mock.ts",
    "apps/web/src/lib/store/index.ts",
  ]);
});

test("names mock files, fixtures, mocks/, lib/mock and dev/ as mock modules", () => {
  const modules = [
    "apps/web/src/features/approvals/services/approvals-service.mock.ts",
    "apps/web/src/features/approvals/services/approvals-service.http.ts",
    "apps/web/src/features/approvals/mocks/approvals.fixtures.ts",
    "apps/web/src/lib/mock/run-mock.ts",
    "apps/web/src/lib/mock-free/a.ts",
    "apps/web/src/dev/toolbar/toolbar.tsx",
    "apps/web/src/app/(dev)/layout.tsx",
    "packages/tokens/generated/tokens.ts",
  ];
  assert.deepEqual(mockModules(modules, SRC), [
    "apps/web/src/features/approvals/services/approvals-service.mock.ts",
    "apps/web/src/features/approvals/mocks/approvals.fixtures.ts",
    "apps/web/src/lib/mock/run-mock.ts",
    "apps/web/src/dev/toolbar/toolbar.tsx",
  ]);
});

test("ignores generated and external sources", () => {
  assert.equal(normalise("webpack://next/x.js", "/r/a.map", "/r"), null);
  assert.equal(normalise("../../../../../outside.ts", "/r/a/b.map", "/r"), null);
});
// Unit tests of the bundle scan behind the live build check, on sample source maps; run with node --test.
