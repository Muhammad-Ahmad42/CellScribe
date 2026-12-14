import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { senderAllowlistService } from "./sender-allowlist-service.http";
import { fileRulesService } from "./file-rules-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const BASE = `/v1/workspaces/${WS}`;

describe("the live rules services (J10)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("J10 puts the file rules with If-Match and the key", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await fileRulesService
      .replace(WS, { rules: [] }, { idempotencyKey: "key-1", ifMatch: '"4"' })
      .catch(() => null);
    const sent = adapter.requests[0];
    expect(sent?.method).toBe("put");
    expect(sent?.url).toBe(`${BASE}/file-rules`);
    expect(sent?.headers.get("If-Match")).toBe('"4"');
    expect(sent?.headers.get("Idempotency-Key")).toBe("key-1");
  });

  it("J10 deletes an allowlist entry by its ID without a body", async () => {
    adapter = installFakeAdapter(() => ({ status: 204 }));
    await senderAllowlistService.remove(WS, "entry-1");
    expect(adapter.requests[0]?.method).toBe("delete");
    expect(adapter.requests[0]?.url).toBe(`${BASE}/sender-allowlist/entry-1`);
  });
});
// Tests the live file rules and allowlist services: the PUT headers and the DELETE address.
