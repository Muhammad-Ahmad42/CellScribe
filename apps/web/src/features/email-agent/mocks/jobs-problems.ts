import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { REPLY_SOURCE } from "./reply-problems";

const gone = appError("not_found", { status: 404, title: "Not found" });

const PROBLEMS = {
  notFound: gone,
  jobsRetryGone: gone,
  jobsRetryNotFailed: appError("conflict", {
    status: 409,
    title: "The job is no longer failed",
  }),
  jobsRetryForbidden: problemFixtures.forbidden,
  jobsRetryRateLimited: problemFixtures.rateLimited,
  jobsRetryTimeout: problemFixtures.timeout,
} satisfies Record<string, AppError>;

export type JobProblem = keyof typeof PROBLEMS;

export const RETRY_PROBLEMS: readonly JobProblem[] = [
  "jobsRetryGone",
  "jobsRetryNotFailed",
  "jobsRetryForbidden",
  "jobsRetryRateLimited",
  "jobsRetryTimeout",
];

export function failJob(name: JobProblem): never {
  const problem = structuredClone<AppError>(PROBLEMS[name]);
  signalFailure(problem, { url: null, method: null, source: REPLY_SOURCE });
  throw problem;
}

export function forcedRetryProblem(): JobProblem | null {
  const variant = variantFor(REPLY_SOURCE);
  return RETRY_PROBLEMS.find((name) => name === variant) ?? null;
}
// Mock only: the problems F4's retry meets (F4 §7), each signalled as a live one would be, and the one a variant forces.
