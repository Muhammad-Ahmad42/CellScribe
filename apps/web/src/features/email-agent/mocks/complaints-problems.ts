import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { REPLY_SOURCE } from "./reply-problems";

const PROBLEMS = {
  notFound: appError("not_found", { status: 404, title: "Not found" }),
  forbidden: problemFixtures.forbidden,
  rateLimited: problemFixtures.rateLimited,
  timeout: problemFixtures.timeout,
  alreadySentForApproval: appError("conflict", {
    status: 409,
    title: "Already sent for approval",
  }),
  contentChanged: appError("conflict", {
    status: 412,
    title: "Changed since read",
  }),
  ifMatchRequired: appError("defect", {
    status: 428,
    title: "If-Match is required",
  }),
  invalid: appError("validation", {
    status: 422,
    title: "Invalid input",
    fields: { body: ["Write the reply before you save it."] },
  }),
} satisfies Record<string, AppError>;

export type ComplaintProblem = keyof typeof PROBLEMS;

export function failComplaint(name: ComplaintProblem): never {
  const problem = structuredClone<AppError>(PROBLEMS[name]);
  signalFailure(problem, {
    url: null,
    method: null,
    source: REPLY_SOURCE,
  });
  throw problem;
}

const FORCED: Readonly<Record<string, ComplaintProblem>> = {
  complaintsAlreadySent: "alreadySentForApproval",
  complaintsSendForbidden: "forbidden",
  complaintsSendRateLimited: "rateLimited",
  complaintsSendTimeout: "timeout",
};

export function forcedSendProblem(): ComplaintProblem | null {
  return FORCED[variantFor(REPLY_SOURCE) ?? ""] ?? null;
}

export function forcedEditProblem(): ComplaintProblem | null {
  const variant = variantFor(REPLY_SOURCE);
  if (variant === "contentChanged") return "contentChanged";
  return variant === "replyInvalid" ? "invalid" : null;
}
// Mock only: the problems F8's writes meet (F8 §8), each signalled as a live one would be, and the ones a variant forces.
