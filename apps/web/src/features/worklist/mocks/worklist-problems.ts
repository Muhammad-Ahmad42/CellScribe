import { type AppError, appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

import type { WorklistVariant } from "./variants";

const TRACE = "9a3c5e7f1b2d4a6c8e0f1a3b5c7d9e2f";

export const worklistProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: TRACE,
  }),
  contentChanged: appError("conflict", {
    status: 412,
    title: "This note changed since you opened it.",
    traceId: TRACE,
  }),
  issueSuperseded: appError("conflict", {
    status: 409,
    title: "A newer analysis replaced this issue.",
    traceId: TRACE,
  }),
  approvalAlreadyDecided: appError("conflict", {
    status: 409,
    title: "Someone already decided this note.",
    traceId: TRACE,
  }),
  ifMatchRequired: appError("defect", {
    status: 428,
    title: "If-Match is required.",
    traceId: TRACE,
  }),
  textRequired: appError("validation", {
    status: 422,
    title: "Invalid input",
    fields: { text: ["Write the note before you save it."] },
    traceId: TRACE,
  }),
  textTooLong: appError("validation", {
    status: 422,
    title: "Invalid input",
    fields: { text: ["Shorten the note to 4,000 characters or fewer."] },
    traceId: TRACE,
  }),
  reasonRequired: appError("validation", {
    status: 422,
    title: "Invalid input",
    fields: { reason_code: ["Choose a reason."] },
    traceId: TRACE,
  }),
} satisfies Record<string, AppError>;

export const DECISION_PROBLEMS: Partial<Record<WorklistVariant, AppError>> = {
  noteDecided: worklistProblems.approvalAlreadyDecided,
  noteDecisionGone: worklistProblems.notFound,
  noteDecisionInvalid: worklistProblems.reasonRequired,
  noteDecisionForbidden: problemFixtures.forbidden,
  noteDecisionRateLimited: problemFixtures.rateLimited,
  noteDecisionTimeout: problemFixtures.timeout,
};
// Mock only: the worklist's problems (D4 §6; O7 §8) as the contract answers them, and the variants that force one on a decision.
