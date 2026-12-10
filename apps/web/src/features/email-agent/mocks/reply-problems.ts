import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

export const REPLY_SOURCE = "emailAgent";

const gone = appError("not_found", { status: 404, title: "Not found" });

const PROBLEMS = {
  notFound: gone,
  decisionAlreadyDecided: appError("conflict", {
    status: 409,
    title: "Already decided",
  }),
  decisionGone: gone,
  decisionForbidden: problemFixtures.forbidden,
  decisionRateLimited: problemFixtures.rateLimited,
  decisionTimeout: problemFixtures.timeout,
  contentChanged: appError("conflict", {
    status: 412,
    title: "Changed since read",
  }),
  ifMatchRequired: appError("defect", {
    status: 428,
    title: "If-Match is required",
  }),
  replyInvalid: appError("validation", {
    status: 422,
    title: "Invalid input",
    fields: { body: ["Write the reply before you save it."] },
  }),
} satisfies Record<string, AppError>;

export type ReplyProblem = keyof typeof PROBLEMS;

export function fail(name: ReplyProblem): never {
  const problem = structuredClone<AppError>(PROBLEMS[name]);
  signalFailure(problem, { url: null, method: null, source: REPLY_SOURCE });
  throw problem;
}

export function forcedBy(names: readonly ReplyProblem[]): ReplyProblem | null {
  const variant = variantFor(REPLY_SOURCE);
  return names.find((name) => name === variant) ?? null;
}
// Mock only: the problems F5's reads and writes meet (F5 §8), each signalled as a live one would be, and the one a variant forces.
