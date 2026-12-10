import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { notificationsService } from "./notifications-service.http";

const WS = "11111111-1111-4111-8111-111111111111";

describe("notificationsService (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads the count from the workspace's path", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { count: 2 } }));
    await expect(notificationsService.getUnreadCount(WS)).resolves.toEqual({
      count: 2,
    });
    expect(adapter.requests[0]?.url).toBe(
      `/v1/workspaces/${WS}/notifications/unread-count`,
    );
  });

  it("raises a defect when the answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { n: 2 } }));
    await expect(notificationsService.getUnreadCount(WS)).rejects.toMatchObject(
      { kind: "defect" },
    );
  });

  it("maps a forbidden answer to a permission error", async () => {
    adapter = installFakeAdapter(() => ({ status: 403 }));
    await expect(notificationsService.getUnreadCount(WS)).rejects.toMatchObject(
      { kind: "permission" },
    );
  });
});
// Tests the live notifications service with the fake adapter: the path, the parse and the failure mapping.
