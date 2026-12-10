import { afterEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  signatureIssuePageSchema,
  signaturePageSchema,
} from "../schemas/fault-signature-schema";
import { faultSignaturesService } from "./fault-signatures-service.mock";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const X2 = "019a6f60-3b4c-7d5e-8f60-718293a4b5c6";
const query = { family: null, sort: "-fired_cells_today", limit: 200 } as const;

afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("D7 mock fault signatures service", () => {
  it("D7 answers the contract's shape, sorted by today's count", async () => {
    const page = await faultSignaturesService.listSignatures(WS, query);
    expect(signaturePageSchema.safeParse(page).success).toBe(true);
    expect(page.data[0]?.name).toBe("X2 degradation");
    expect(page.data.at(-1)?.fired_cells_today).toBe(0);
  });

  it("D7 filters by family and sorts a missing count last", async () => {
    const one = await faultSignaturesService.listSignatures(WS, {
      ...query,
      family: "power",
    });
    expect(one.data).toHaveLength(1);
    setMockControls({ scenario: "partial" });
    const page = await faultSignaturesService.listSignatures(WS, query);
    expect(page.data.slice(-2).every((r) => r.fired_cells_today === null)).toBe(
      true,
    );
    expect(
      page.data.some((r) => r.counts_missing?.code === "not_counted"),
    ).toBe(true);
  });

  it("D7 lists a rule's latest issues, ten at a time, and none for a rule that never fired", async () => {
    const page = await faultSignaturesService.listIssues(WS, X2, { limit: 10 });
    expect(signatureIssuePageSchema.safeParse(page).success).toBe(true);
    expect(page.data.length).toBeGreaterThan(0);
    const never = await faultSignaturesService.listIssues(
      WS,
      "019a6f67-a2b3-74c5-9ad7-e8f90a1b2c3d",
      { limit: 10 },
    );
    expect(never.data).toEqual([]);
  });

  it("D7 stamps the stale scenario with the API's mark", async () => {
    setMockControls({ scenario: "stale" });
    const page = await faultSignaturesService.listSignatures(WS, query);
    expect(page.stale?.last_file_at).toBe("2026-11-15T03:12:00Z");
  });
});
// Tests the mock fault signatures service (D7): the shape, family and sort, the issues of a rule, and the stale scenario.
