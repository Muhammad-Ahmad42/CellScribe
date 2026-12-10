import { appError } from "@/lib/errors";

import { PROBLEM } from "../lib/problem-types";

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

const problem = (
  kind: Parameters<typeof appError>[0],
  status: number,
  type: string,
  title: string,
) => appError(kind, { status, type, title, traceId: TRACE });

export const credentialProblems = {
  invitationExpired: () =>
    problem(
      "not_found",
      410,
      PROBLEM.invitationExpired,
      "This invitation has expired",
    ),
  invitationUsed: () =>
    problem(
      "conflict",
      409,
      PROBLEM.invitationUsed,
      "This invitation was already used",
    ),
  invitationInvalid: () =>
    problem(
      "not_found",
      404,
      PROBLEM.invitationInvalid,
      "This invitation link isn't valid",
    ),
  emailMismatch: () =>
    problem(
      "permission",
      403,
      PROBLEM.invitationEmailMismatch,
      "This invitation is for another address",
    ),
  emailNotVerified: () =>
    problem(
      "permission",
      403,
      PROBLEM.emailNotVerified,
      "The address is not verified",
    ),
  accountExists: () =>
    problem(
      "conflict",
      409,
      PROBLEM.accountExists,
      "This address already has an account",
    ),
  resetLinkExpired: () =>
    problem(
      "not_found",
      410,
      PROBLEM.resetLinkExpired,
      "This link has expired",
    ),
  password: (code: "too_common" | "too_long") =>
    appError("validation", {
      status: 422,
      title: "Invalid input",
      traceId: TRACE,
      codes: { password: [code] },
      fields: { password: [code] },
    }),
  rateLimited: (seconds: number) =>
    appError("rate_limited", {
      status: 429,
      title: "Too many requests",
      traceId: TRACE,
      retryAfter: seconds,
      safeToRetry: true,
    }),
};
// Mock only: the problem+json answers of A2 to A5 as AppError values, each with its problem type or its field code.
