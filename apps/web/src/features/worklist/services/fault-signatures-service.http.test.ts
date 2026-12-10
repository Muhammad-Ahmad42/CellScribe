import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { faultSignaturesFixtures } from "../mocks/fault-signatures.fixtures";
import { faultSignaturesService } from "./fault-signatures-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const X2 = "019a6f60-3b4c-7d5e-8f60-718293a4b5c6";
const BASE = `/v1/workspaces/${WS}/fault-signatures`;

describe("D7 live fault signatures service", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("D7 asks with the family and sort and parses the rules", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: faultSignaturesFixtures.faultSignaturesSample,
    }));
    const page = await faultSignaturesService.listSignatures(WS, {
      family: "transport",
      sort: "-fired_90d",
      limit: 200,
    });
    expect(page.data).toHaveLength(8);
    expect(adapter.requests[0]?.url).toBe(BASE);
    expect(adapter.requests[0]?.params).toMatchObject({
      family: "transport",
      sort: "-fired_90d",
    });
  });

  it("D7 reads a rule's issues from the sub-path", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [], next_cursor: null },
    }));
    await faultSignaturesService.listIssues(WS, X2, { limit: 10 });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/${X2}/issues`);
    expect(adapter.requests[0]?.params).toMatchObject({ limit: "10" });
  });

  it("D7 turns an answer that breaks the contract into a defect", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { data: 1 } }));
    await expect(
      faultSignaturesService.listSignatures(WS, {
        family: null,
        sort: "name",
        limit: 5,
      }),
    ).rejects.toMatchObject({ kind: "defect" });
  });
});
// Tests the live fault signatures service (D7): its paths and query, and the Zod check of what comes back.
