import { problemFixtures } from "@/lib/mock";

import type { ManagerOverview } from "../schemas/manager-overview-schema";
import { managerOverviewFixtures } from "./manager-overview.fixtures";

const TRACE = "8d0f2b4c6e1a3c5e7a9b0d2f4c6e8a1b";
const gone = { status: "unavailable" as const, trace_id: TRACE, value: null };

function withoutPart(name: "availability" | "issues" | "impact") {
  const view = structuredClone(managerOverviewFixtures.referenceDay);
  view[name] = { ...view[name], ...gone };
  return view;
}

const SHAPES: Readonly<Record<string, () => ManagerOverview>> = {
  overviewNotEnough: () => structuredClone(managerOverviewFixtures.notEnough),
  overviewNoCounters: () => structuredClone(managerOverviewFixtures.noCounters),
  overviewAvailabilityFails: () => withoutPart("availability"),
  overviewIssuesFail: () => withoutPart("issues"),
  overviewImpactFails: () => withoutPart("impact"),
};

export const OVERVIEW_VARIANTS: readonly string[] = [
  ...Object.keys(SHAPES),
  "overviewFails",
  "overviewRateLimited",
];

export function overviewFailure(variant: string | null) {
  if (variant === "overviewFails") return problemFixtures.timeout;
  if (variant === "overviewRateLimited") return problemFixtures.rateLimited;
  return null;
}

export function overviewFor(variant: string | null): ManagerOverview {
  const shape = variant ? SHAPES[variant] : undefined;
  return shape?.() ?? structuredClone(managerOverviewFixtures.referenceDay);
}
// H1's switcher variants (H1 §8): a short history, missing counts, each part failing alone, a failing read and a rate limit.
