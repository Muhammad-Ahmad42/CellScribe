import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { auditService } from "./audit-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const BASE = `/v1/workspaces/${WS}`;

describe("the live audit (K-audit)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("lists audit entries with the filters, limit and cursor", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await expect(
      auditService.list(WS, {
        actor: "a",
        kind: "approval",
        since: "2026-11-01",
        until: "2026-11-17",
        limit: 50,
        cursor: "c",
      } as never),
    ).rejects.toMatchObject({ kind: "defect" });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/audit`);
    expect(adapter.requests[0]?.params).toMatchObject({
      actor: "a",
      kind: "approval",
      limit: 50,
      cursor: "c",
    });
  });

  it("reads one event and the chain from their paths", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await expect(auditService.get(WS, 7)).rejects.toMatchObject({
      kind: "defect",
    });
    await expect(auditService.chain(WS)).rejects.toMatchObject({
      kind: "defect",
    });
    expect(adapter.requests.map((request) => request.url)).toEqual([
      `${BASE}/audit/7`,
      `${BASE}/audit/chain`,
    ]);
  });

  it("starts a chain check with POST and the key, no If-Match", async () => {
    adapter = installFakeAdapter(() => ({ status: 202, data: {} }));
    await expect(
      auditService.verify(WS, { idempotencyKey: "k", ifMatch: '"1"' }),
    ).rejects.toMatchObject({ kind: "defect" });
    expect(adapter.requests[0]?.method).toBe("post");
    expect(adapter.requests[0]?.url).toBe(`${BASE}/audit/verify`);
    expect(adapter.requests[0]?.headers.has("If-Match")).toBe(false);
  });
});
// Tests the live audit service with the fake adapter: paths, methods, query names and headers.
