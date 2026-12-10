import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { HELD_IDS, quarantineFixtures } from "../mocks/quarantine.fixtures";
import { quarantineService } from "./quarantine-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const KEY = { idempotencyKey: "019a8d10-aaaa-7bbb-8ccc-1d2e3f4a5b6c" };
const BASE = `/v1/workspaces/${WS}/quarantine`;
const ONE = `${BASE}/${HELD_IDS.statement}`;

describe("the live quarantine service (F7)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("lists held emails with the cursor and limit", async () => {
    const page = { data: quarantineFixtures.list, total: 8, next_cursor: null };
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    await expect(
      quarantineService.list(WS, { cursor: "50", limit: 50 }),
    ).resolves.toEqual(page);
    expect(adapter.requests[0]?.url).toBe(BASE);
    expect(adapter.requests[0]?.params).toMatchObject({
      cursor: "50",
      limit: 50,
    });
  });

  it("reads one held email from its own path", async () => {
    const detail = quarantineFixtures.details[6]!;
    adapter = installFakeAdapter(() => ({ status: 200, data: detail }));
    await expect(
      quarantineService.get(WS, HELD_IDS.statement),
    ).resolves.toEqual(detail);
    expect(adapter.requests[0]?.url).toBe(ONE);
  });

  it("sends each write to its own path with the press's key and no body", async () => {
    adapter = installFakeAdapter(() => ({
      status: 202,
      data: {
        email_id: HELD_IDS.statement,
        released_by: {
          id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
          name: "Ali Example",
        },
        released_at: "2026-11-18T05:31:00Z",
        job: { id: "1851" },
      },
    }));
    await quarantineService.release(WS, HELD_IDS.statement, KEY);
    const [request] = adapter.requests;
    expect(request?.method).toBe("post");
    expect(request?.url).toBe(`${ONE}/release`);
    expect(request?.headers["Idempotency-Key"]).toBe(KEY.idempotencyKey);
    expect(request?.headers["If-Match"]).toBeUndefined();
    expect(request?.data ?? null).toBeNull();
  });

  it("deletes with its key and refuses an answer that breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 204, data: null }));
    await quarantineService.remove(WS, HELD_IDS.statement, KEY);
    expect(adapter.requests[0]?.method).toBe("delete");
    expect(adapter.requests[0]?.headers["Idempotency-Key"]).toBe(
      KEY.idempotencyKey,
    );
    adapter.restore();
    adapter = installFakeAdapter(() => ({ status: 201, data: { pattern: 3 } }));
    await expect(
      quarantineService.allowSender(WS, HELD_IDS.statement, KEY),
    ).rejects.toMatchObject({ kind: "defect" });
  });
});
// Unit tests of F7's live service: each path, the key on each write, and an answer that breaks the contract refused.
