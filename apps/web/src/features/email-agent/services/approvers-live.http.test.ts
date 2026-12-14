import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { approversService } from "./approvers-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const BASE = `/v1/workspaces/${WS}`;

describe("the live approvers (J10)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("replaces approvers with PUT, If-Match and the key", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await expect(
      approversService.replace(WS, {} as never, {
        idempotencyKey: "k",
        ifMatch: '"2"',
      }),
    ).rejects.toMatchObject({ kind: "defect" });
    expect(adapter.requests[0]?.method).toBe("put");
    expect(adapter.requests[0]?.url).toBe(`${BASE}/approvers`);
    expect(adapter.requests[0]?.headers.get("If-Match")).toBe('"2"');
  });

  it("asks for candidates by subject_type", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await expect(
      approversService.candidates(WS, "complaint_assignee"),
    ).rejects.toMatchObject({ kind: "defect" });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/approvers/candidates`);
    expect(adapter.requests[0]?.params).toEqual({
      subject_type: "complaint_assignee",
    });
  });
});
// Tests the live approvers service with the fake adapter: paths, methods, query names and headers.
