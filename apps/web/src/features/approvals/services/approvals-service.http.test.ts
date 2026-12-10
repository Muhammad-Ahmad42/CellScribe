import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { approvalsService } from "./approvals-service.http";

const WS = "11111111-1111-4111-8111-111111111111";

describe("approvalsService (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads the count from the workspace's path", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { count: 3 } }));
    await expect(approvalsService.getWaitingCount(WS)).resolves.toEqual({
      count: 3,
    });
    expect(adapter.requests[0]?.url).toBe(
      `/v1/workspaces/${WS}/approvals/count`,
    );
  });

  it("raises a defect when the answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { count: -1 } }));
    await expect(approvalsService.getWaitingCount(WS)).rejects.toMatchObject({
      kind: "defect",
    });
  });

  it("maps a server failure to an app error", async () => {
    adapter = installFakeAdapter(() => ({ status: 503 }));
    await expect(approvalsService.getWaitingCount(WS)).rejects.toMatchObject({
      kind: "unavailable",
    });
  });
});
// Tests the live approvals service with the fake adapter: the path, the parse and the failure mapping.
