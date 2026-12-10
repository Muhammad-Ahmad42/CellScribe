import { appError } from "@/lib/errors";

import type { UsageReport } from "../schemas/usage-schema";
import { plansProblems, plansVariant } from "./plans-mock-access";
import { usageByPeriod, usagePartial } from "./usage.fixtures";

export function mockUsage(period: string | null): UsageReport {
  const variant = plansVariant();
  if (variant === "plansUsageError") {
    throw structuredClone(plansProblems.unavailable);
  }
  if (variant === "plansUsagePartial") return structuredClone(usagePartial);
  if (period === null) return structuredClone(usageByPeriod["2026-11"]!);
  const held = usageByPeriod[period];
  if (!held) {
    throw appError("validation", {
      status: 422,
      type: "/problems/validation",
      title: "The period has problems",
      fields: { "/period": ["Choose a month from the list."] },
    });
  }
  return structuredClone(held);
}
// Mock only: J18's usage for a month, a partial month, an unknown month refused with 422, and a failing read.
