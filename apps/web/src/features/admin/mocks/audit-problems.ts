import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

const SOURCE = "admin";

export const auditProblems = {
  timeout: problemFixtures.timeout,
  rateLimited: problemFixtures.rateLimited,
  checkRateLimited: { ...problemFixtures.rateLimited, retryAfter: 420 },
  checkRunning: appError("conflict", {
    status: 409,
    type: "/problems/check-running",
    title: "A check is already running",
    traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
  }),
  forbidden: {
    ...problemFixtures.forbidden,
    detail: "Checking the chain needs the Workspace admin role.",
    requiredRoles: ["Workspace admin"],
  },
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "7d2f9b1c4e6a80357b9d1f3a5c7e9024",
  }),
  exportTooLarge: appError("validation", {
    status: 422,
    type: "/problems/export-too-large",
    title: "Too large to export at once",
    traceId: "3a5c7e9b1d2f4a6c8e0b2d4f6a8c0e1b",
  }),
} satisfies Record<string, AppError>;

export type AuditProblem = keyof typeof auditProblems;

export function failAudit(name: AuditProblem): never {
  const problem = structuredClone<AppError>(auditProblems[name]);
  signalFailure(problem, { url: null, method: null, source: SOURCE });
  throw problem;
}
// Mock only: J14's problems: time-out, 429 on a read or a check, 409 check running, 403, 404 for an unknown event, 422 too large.
