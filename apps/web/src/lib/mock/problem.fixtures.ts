import type { AppError } from "@/lib/errors/app-error";
import { appError } from "@/lib/errors/as-app-error";
import { TIMEOUT_TITLE } from "@/lib/errors/error-cause";

export const problemFixtures = {
  timeout: appError("unavailable", {
    title: TIMEOUT_TITLE,
    safeToRetry: true,
    cause: "timeout",
  }),
  unavailable: appError("unavailable", {
    status: 503,
    title: "Service unavailable",
    detail: "The service could not answer in time.",
    traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
    safeToRetry: true,
    cause: "server",
  }),
  rateLimited: appError("rate_limited", {
    status: 429,
    title: "Too many requests",
    traceId: "7c1e9a2b5d3f4e6a8b0c2d4e6f8a1b3c",
    retryAfter: 30,
    safeToRetry: true,
  }),
  forbidden: appError("permission", {
    status: 403,
    title: "Not allowed",
    detail:
      "Opening approvals needs the Reviewer or Manager role in North region.",
    traceId: "0d2f4a6c8e1b3d5f7a9c0e2b4d6f8a1c",
    safeToRetry: true,
    requiredRoles: ["Reviewer", "Manager"],
  }),
} satisfies Record<string, AppError>;

export type ProblemFixture = keyof typeof problemFixtures;

export const ERROR_FIXTURES: readonly ProblemFixture[] = [
  "timeout",
  "unavailable",
  "rateLimited",
];
// The problem fixtures mock services fail with (C1 §6): a time-out, a server problem, a rate limit and a missing permission.
