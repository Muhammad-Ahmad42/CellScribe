import { describe, expect, it } from "vitest";

import { countSchema } from "@/lib/counts";

import {
  approvalPageSchema,
  approvalRulesSchema,
  approvalsSummarySchema,
} from "../schemas/approval-schema";
import { approvalRulesFixtures } from "./approval-rules.fixtures";
import {
  approvalsFixtures,
  CHECKED_AT,
  countFixtures,
} from "./approvals.fixtures";

const LISTS = [
  "waitingForYou",
  "waitingForOthers",
  "decidedToday",
  "waitingForYouLong",
  "approveNotAllowed",
] as const;

describe("approvalsFixtures", () => {
  it("holds the counts C1 §6 names", () => {
    expect(approvalsFixtures.waitingCount.count).toBe(3);
    expect(approvalsFixtures.waitingCountNone.count).toBe(0);
    expect(approvalsFixtures.waitingCountMany.count).toBe(120);
  });

  it.each(Object.entries(countFixtures))(
    "count %s parses",
    (_name, fixture) => {
      expect(countSchema.safeParse(fixture).success).toBe(true);
    },
  );

  it.each(LISTS)("list %s parses as a page", (name) => {
    const page = {
      checked_at: CHECKED_AT,
      data: approvalsFixtures[name],
      next_cursor: null,
    };
    expect(approvalPageSchema.safeParse(page).success).toBe(true);
  });

  it("holds the board's sizes and the long list", () => {
    expect(approvalsFixtures.waitingForYou).toHaveLength(3);
    expect(approvalsFixtures.waitingForOthers).toHaveLength(5);
    expect(approvalsFixtures.decidedToday).toHaveLength(4);
    expect(approvalsFixtures.waitingForYouLong).toHaveLength(80);
    expect(
      approvalsSummarySchema.safeParse(approvalsFixtures.summary).success,
    ).toBe(true);
  });

  it.each(Object.entries(approvalRulesFixtures))(
    "rules %s parse",
    (_name, fixture) => {
      expect(approvalRulesSchema.safeParse(fixture).success).toBe(true);
    },
  );
});
// Tests that every approvals fixture parses with the contract's schema: counts, pages, the summary and the rules.
