// @vitest-environment node
import { join } from "node:path";

import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const WEB_ROOT = join(import.meta.dirname, "..", "..", "..");
const STARTUP_MS = 60000;
let eslint: ESLint;

async function rulesHit(path: string, code: string, tag: string) {
  const [result] = await eslint.lintText(code, {
    filePath: join(WEB_ROOT, path),
  });
  return (result?.messages ?? [])
    .filter((message) => message.message.includes(tag))
    .map((message) => message.ruleId);
}

const MODULE_STORE = `import { createStore } from "zustand";\nexport const counter = createStore(() => ({ count: 0 }));\n`;
const FACTORY_STORE = `import { createStore } from "zustand";\nexport function makeCounter() {\n  return createStore<{ count: number }>()(() => ({ count: 0 }));\n}\n`;
const SESSION_MOCK = `export { sessionService } from "@/lib/session/services/session-service.mock";\n`;

beforeAll(() => {
  eslint = new ESLint({ cwd: WEB_ROOT });
}, STARTUP_MS);

describe("06d L6: no module-level Zustand store outside dev/", () => {
  it(
    "fails a store made at module level",
    { timeout: STARTUP_MS },
    async () => {
      expect(
        await rulesHit("src/lib/demo/counter.ts", MODULE_STORE, "06d L6"),
      ).toEqual(["no-restricted-syntax"]);
    },
  );

  it("allows createStore inside a factory", async () => {
    expect(
      await rulesHit("src/lib/demo/counter.ts", FACTORY_STORE, "06d L6"),
    ).toEqual([]);
  });

  it("fails zustand's create, which makes a module-level hook store", async () => {
    const code = `import { create } from "zustand";\nexport const make = () => create(() => ({}));\n`;
    expect(
      await rulesHit("src/features/approvals/store/x.ts", code, "06d L6"),
    ).toEqual(["no-restricted-imports"]);
  });

  it("allows a module-level store in dev/", async () => {
    expect(
      await rulesHit(
        "src/dev/toolbar/toolbar-store.ts",
        MODULE_STORE,
        "06d L6",
      ),
    ).toEqual([]);
  });
});

describe("06d L3 and the build-time data source (06 §7)", () => {
  it("lets a lib/*/services index import its mock", async () => {
    expect(
      await rulesHit(
        "src/lib/session/services/index.ts",
        SESSION_MOCK,
        "06d L3",
      ),
    ).toEqual([]);
  });

  it("lets lib/*/mocks/ use lib/mock and name role presets", async () => {
    const code = `import { runMock } from "@/lib/mock";\nexport const preset = { id: "manager", run: runMock };\n`;
    const path = "src/lib/session/mocks/role-presets.ts";
    expect(await rulesHit(path, code, "06d L3")).toEqual([]);
    expect(await rulesHit(path, code, "06d L7")).toEqual([]);
    expect(
      await rulesHit("src/lib/session/role-presets.ts", code, "06d L7"),
    ).toEqual(["no-restricted-syntax"]);
  });

  it("fails the same import anywhere else in lib", async () => {
    expect(
      await rulesHit(
        "src/lib/session/session-store.ts",
        SESSION_MOCK,
        "06d L3",
      ),
    ).toEqual(["no-restricted-imports"]);
  });

  it("fails a direct zod import outside lib/zod, which turns eval off", async () => {
    const code = `import { z } from "zod";\nexport const name = z.string();\n`;
    expect(
      await rulesHit("src/lib/counts/count-schema.ts", code, "ADR 0014"),
    ).toEqual(["no-restricted-imports"]);
    expect(await rulesHit("src/lib/zod/index.ts", code, "ADR 0014")).toEqual(
      [],
    );
  });

  it("fails a relative mock import, which the live alias would miss", async () => {
    const code = `export { approvalsService } from "./approvals-service.mock";\n`;
    expect(
      await rulesHit("src/features/approvals/services/index.ts", code, "06 §7"),
    ).toEqual(["no-restricted-imports"]);
  });
});

describe("06d L2, L8 and L9 in the data layer", () => {
  it("fails axios outside lib/http", async () => {
    const code = `import axios from "axios";\nexport const client = axios;\n`;
    expect(await rulesHit("src/lib/store/x.ts", code, "06d L2")).toEqual([
      "no-restricted-imports",
    ]);
  });

  it("lets an *.http.test.ts use the fake adapter, and no other test", async () => {
    const code = `import { installFakeAdapter } from "@/lib/http/fake-adapter";\nexport const fake = installFakeAdapter;\n`;
    expect(
      await rulesHit(
        "src/features/approvals/services/approvals-service.http.test.ts",
        code,
        "06d L2",
      ),
    ).toEqual([]);
    expect(
      await rulesHit(
        "src/features/approvals/store/approvals-store.test.ts",
        code,
        "06d L2",
      ),
    ).toEqual(["no-restricted-imports"]);
  });

  it("fails browser storage in a store", async () => {
    const code = `export const read = () => window.localStorage.getItem("k");\n`;
    expect(await rulesHit("src/lib/store/x.ts", code, "06d L8")).toContain(
      "no-restricted-syntax",
    );
  });

  it("fails fetch in lib/store and allows it in lib/errors", async () => {
    const code = `export const send = () => fetch("/api/tunnel");\n`;
    expect(await rulesHit("src/lib/store/x.ts", code, "06d L9")).toEqual([
      "no-restricted-globals",
    ]);
    expect(await rulesHit("src/lib/errors/tunnel.ts", code, "06d L9")).toEqual(
      [],
    );
  });
});
// Proves 06d L2, L3, L6, L8 and L9 and the relative mock guard by linting sample files with the app's own ESLint config.
