import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { approvalRulesFixtures } from "../mocks/approval-rules.fixtures";
import { approvalsFixtures, CHECKED_AT } from "../mocks/approvals.fixtures";
import { approvalRulesService } from "./approval-rules-service.http";
import { approvalsService } from "./approvals-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const OPTIONS = { idempotencyKey: "key-1", ifMatch: null };

describe("approvals services (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads one tab with its view, type, limit and cursor", async () => {
    const page = {
      checked_at: CHECKED_AT,
      data: approvalsFixtures.waitingForYou,
      next_cursor: null,
    };
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    const query = {
      view: "decided_today" as const,
      type: "note" as const,
      limit: 50,
      cursor: "c1",
    };
    await expect(approvalsService.list(WS, query)).resolves.toEqual(page);
    expect(adapter.requests[0]?.url).toBe(`/v1/workspaces/${WS}/approvals`);
    expect(adapter.requests[0]?.params).toEqual({
      view: "decided_today",
      type: "note",
      limit: 50,
      cursor: "c1",
    });
  });

  it("reads the summary and the rules", async () => {
    adapter = installFakeAdapter((request) => ({
      status: 200,
      data: request.url?.endsWith("/summary")
        ? approvalsFixtures.summary
        : approvalRulesFixtures.northRegion,
    }));
    await expect(approvalsService.getSummary(WS)).resolves.toEqual(
      approvalsFixtures.summary,
    );
    await expect(approvalRulesService.getRules(WS)).resolves.toEqual(
      approvalRulesFixtures.northRegion,
    );
  });

  it("posts a decision with its Idempotency-Key and no If-Match", async () => {
    const decided = {
      ...approvalsFixtures.waitingForYou[0],
      status: "decided",
    };
    adapter = installFakeAdapter(() => ({ status: 200, data: decided }));
    const body = { decision: "approved" as const, content_hash: "sha256:x" };
    await approvalsService.decide(
      WS,
      "019a8c42-8c33-7d44-9e55-af66b077c802",
      body,
      OPTIONS,
    );
    const sent = adapter.requests[0];
    expect(sent?.url).toBe(
      `/v1/workspaces/${WS}/approvals/019a8c42-8c33-7d44-9e55-af66b077c802/decision`,
    );
    expect(sent?.headers?.["Idempotency-Key"]).toBe("key-1");
    expect(sent?.headers?.["If-Match"]).toBeUndefined();
    expect(JSON.parse(String(sent?.data))).toEqual(body);
  });

  it("raises a defect when a page breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [{ id: 1 }] },
    }));
    const query = {
      view: "waiting_for_you" as const,
      type: null,
      limit: 3,
      cursor: null,
    };
    await expect(approvalsService.list(WS, query)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live approvals services with the fake adapter: each read's path and parameters, the decision's headers, the contract check.
