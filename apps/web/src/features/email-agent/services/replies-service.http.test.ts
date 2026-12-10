import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { repliesFixtures } from "../mocks/replies.fixtures";
import { repliesService } from "./replies-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const ID = repliesFixtures.regulatorDesk.id;

describe("replies service (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads a reply with its ETag as the version", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: repliesFixtures.regulatorDesk,
      headers: { etag: '"1"' },
    }));
    await expect(repliesService.getReply(WS, ID)).resolves.toEqual({
      reply: repliesFixtures.regulatorDesk,
      version: '"1"',
    });
    expect(adapter.requests[0]?.url).toBe(`/v1/workspaces/${WS}/replies/${ID}`);
  });

  it("edits with If-Match and its Idempotency-Key", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: repliesFixtures.edited,
      headers: { etag: '"2"' },
    }));
    await repliesService.updateReply(WS, ID, "New text", {
      idempotencyKey: "k",
      ifMatch: '"1"',
    });
    const sent = adapter.requests[0];
    expect(sent?.method).toBe("patch");
    expect(sent?.headers?.["If-Match"]).toBe('"1"');
    expect(JSON.parse(String(sent?.data))).toEqual({ body: "New text" });
  });

  it("decides the reply's approval", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    const body = { decision: "approved" as const, content_hash: "sha256:x" };
    await repliesService.decide(
      WS,
      "019a8d13-5b6c-7d7e-8f80-a1b2c3d4e5f5",
      body,
      { idempotencyKey: "k", ifMatch: '"1"' },
    );
    expect(adapter.requests[0]?.url).toBe(
      `/v1/workspaces/${WS}/approvals/019a8d13-5b6c-7d7e-8f80-a1b2c3d4e5f5/decision`,
    );
    expect(adapter.requests[0]?.headers?.["If-Match"]).toBeUndefined();
  });

  it("raises a defect when the reply breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { id: ID } }));
    await expect(repliesService.getReply(WS, ID)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live replies service with the fake adapter: the read and its ETag, the edit's If-Match, the decision, the contract check.
