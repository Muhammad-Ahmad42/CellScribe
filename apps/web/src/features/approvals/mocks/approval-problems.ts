import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

export const approvalProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "5a7c9e1b3d5f4a6c8e0b2d4f6a8c0e2b",
  }),
  approvalAlreadyDecided: appError("conflict", {
    status: 409,
    title: "Already decided",
    detail: "Someone decided this approval first.",
    traceId: "6b8d0f2a4c6e4b7d9f1a3c5e7b9d1f3a",
  }),
  contentChanged: appError("conflict", {
    status: 412,
    title: "Changed since read",
    detail: "The item changed since it was read.",
    traceId: "7c9e1a3b5d7f4c8e0a2b4d6f8a0c2e4b",
  }),
  forbidden: problemFixtures.forbidden,
  rateLimited: problemFixtures.rateLimited,
  timeout: problemFixtures.timeout,
} satisfies Record<string, AppError>;

export type ApprovalProblem = keyof typeof approvalProblems;

export const DECISION_VARIANTS: Readonly<Record<string, ApprovalProblem>> = {
  decisionAlreadyDecided: "approvalAlreadyDecided",
  decisionGone: "notFound",
  decisionForbidden: "forbidden",
  decisionRateLimited: "rateLimited",
  decisionTimeout: "timeout",
  decisionChanged: "contentChanged",
};

export function fail(name: ApprovalProblem): never {
  const problem = structuredClone<AppError>(approvalProblems[name]);
  signalFailure(problem, { url: null, method: null, source: "approvals" });
  throw problem;
}
// Mock only: the problems a decision can meet (E7 §8, F5 §8): 404, 409, 412, 403, 429 and a time-out, and the variants that force each.
