import { problemFixtures } from "@/lib/mock";

import type {
  Operations,
  OperationsPeriod,
} from "../schemas/operations-schema";
import { operationsFixtures } from "./operations.fixtures";

function withoutHealth(): Operations {
  const view = structuredClone(operationsFixtures.last14Days);
  view.data_health = {
    ...view.data_health,
    status: "unavailable",
    trace_id: "8d0f2b4c6e1a3c5e7a9b0d2f4c6e8a1b",
    value: null,
  };
  return view;
}

const SHAPES: Readonly<Record<string, () => Operations>> = {
  operationsHealthFails: withoutHealth,
  operationsNoEmails: () => structuredClone(operationsFixtures.noEmails),
  operationsPartialPeriod: () =>
    structuredClone(operationsFixtures.partialPeriod),
  operationsWithGap: () => structuredClone(operationsFixtures.withGap),
};

export const OPERATIONS_VARIANTS: readonly string[] = [
  ...Object.keys(SHAPES),
  "operationsFails",
  "operationsRateLimited",
  "operationsPeriodFails",
];

export function operationsFailure(
  variant: string | null,
  period: OperationsPeriod,
) {
  if (variant === "operationsFails") return problemFixtures.timeout;
  if (variant === "operationsRateLimited") return problemFixtures.rateLimited;
  if (variant === "operationsPeriodFails" && period !== "14d") {
    return problemFixtures.timeout;
  }
  return null;
}

const BY_PERIOD: Readonly<Record<OperationsPeriod, Operations>> = {
  "7d": operationsFixtures.last7Days,
  "14d": operationsFixtures.last14Days,
  "30d": operationsFixtures.last30Days,
};

export function operationsFor(
  variant: string | null,
  period: OperationsPeriod,
): Operations {
  const shape = variant ? SHAPES[variant] : undefined;
  return shape?.() ?? structuredClone(BY_PERIOD[period]);
}
// H3's switcher variants (H3 §8): no emails, a short history, a gap, a failing read, a rate limit and a read that fails on a period change.
