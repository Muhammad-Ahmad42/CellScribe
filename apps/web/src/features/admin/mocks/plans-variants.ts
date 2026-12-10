import type { SubscriptionFixture } from "./plans.fixtures";

export const PLANS_SHAPES: Readonly<Record<string, SubscriptionFixture>> = {
  plansPilot: "subscriptionPilot",
  plansInvoiceBilled: "subscriptionInvoiceBilled",
  plansPastDue: "subscriptionPastDue",
  plansChangePending: "subscriptionChangePending",
};

export const PLANS_WRITE_FAILURES = {
  plansChangeError: "unavailable",
  plansChangeRateLimited: "rateLimited",
} as const;

export const PLANS_VARIANTS: readonly string[] = [
  ...Object.keys(PLANS_SHAPES),
  ...Object.keys(PLANS_WRITE_FAILURES),
  "plansNoPlan",
  "plansNoBilling",
  "plansCardError",
  "plansDownloadError",
  "plansUsagePartial",
  "plansUsageError",
  "plansInvoicesEmpty",
  "plansInvoicesLong",
  "plansInvoicesError",
];
// J18's switcher variants (J18 §8): the plan states, no billing right, partial usage, invoice lists and refused writes.
