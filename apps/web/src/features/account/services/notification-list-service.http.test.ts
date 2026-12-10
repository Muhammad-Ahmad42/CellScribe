import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { notificationListFixtures } from "../mocks/notification-list.fixtures";
import { notificationListService as service } from "./notification-list-service.http";

const WS = "11111111-1111-4111-8111-111111111111";
const OPTIONS = { idempotencyKey: "key-1", ifMatch: null };
const PAGE = { data: notificationListFixtures.board, next_cursor: "next" };

describe("O3 · notification list service (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("O3 reads 20 a page from the workspace's path, with the cursor", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: PAGE }));
    await expect(service.list(WS, null)).resolves.toEqual(PAGE);
    await service.list(WS, "next");
    expect(adapter.requests[0]?.url).toBe(`/v1/workspaces/${WS}/notifications`);
    expect(adapter.requests[0]?.params).toEqual({ limit: 20 });
    expect(adapter.requests[1]?.params).toEqual({ limit: 20, cursor: "next" });
  });

  it("O3 marks one read with its Idempotency-Key", async () => {
    adapter = installFakeAdapter(() => ({ status: 204 }));
    await service.markRead(WS, "abc", OPTIONS);
    const request = adapter.requests[0];
    expect(request?.method).toBe("post");
    expect(request?.url).toBe(`/v1/workspaces/${WS}/notifications/abc/read`);
    expect(request?.headers.get("Idempotency-Key")).toBe("key-1");
  });

  it("O3 marks all read up to a time and reads the count", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { count: 2 } }));
    await expect(
      service.markAllRead(WS, "2026-11-18T03:41:00Z", OPTIONS),
    ).resolves.toEqual({ count: 2 });
    const request = adapter.requests[0];
    expect(request?.url).toBe(`/v1/workspaces/${WS}/notifications/read-all`);
    expect(JSON.parse(String(request?.data))).toEqual({
      up_to: "2026-11-18T03:41:00Z",
    });
  });

  it("O3 raises a defect when an answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [{ kind: "unknown" }], next_cursor: null },
    }));
    await expect(service.list(WS, null)).rejects.toMatchObject({
      kind: "defect",
    });
  });

  it("O3 maps a server failure to an app error", async () => {
    adapter = installFakeAdapter(() => ({ status: 503 }));
    await expect(service.list(WS, null)).rejects.toMatchObject({
      kind: "unavailable",
    });
  });
});
// Tests the live list service with the fake adapter: paths, paging, the Idempotency-Key, the read-all body, the parse and failures.
