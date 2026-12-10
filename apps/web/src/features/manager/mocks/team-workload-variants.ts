import { appError, type AppError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

export const WORKLOAD_VARIANTS: readonly string[] = [
  "workloadManagerReassigns",
  "workloadNoDecisions",
  "workloadFails",
  "workloadRateLimited",
  "workloadQueueFails",
  "workloadReassignFails",
  "workloadConflict",
];

export const conflictProblem: AppError = appError("conflict", {
  status: 409,
  title: "Someone else changed this issue.",
  type: "/problems/content-changed",
  safeToRetry: false,
});

export function workloadFailure(variant: string | null): AppError | null {
  if (variant === "workloadFails") return problemFixtures.timeout;
  if (variant === "workloadRateLimited") return problemFixtures.rateLimited;
  return null;
}

export function queueFailure(variant: string | null): AppError | null {
  return variant === "workloadQueueFails" ? problemFixtures.unavailable : null;
}

export function reassignFailure(variant: string | null): AppError | null {
  if (variant === "workloadConflict") return conflictProblem;
  if (variant === "workloadReassignFails") return problemFixtures.unavailable;
  return null;
}
// H2's switcher variants (H2 §8): no decided approvals, a failing or rate limited read, a failing queue, a failing or conflicting reassign.
