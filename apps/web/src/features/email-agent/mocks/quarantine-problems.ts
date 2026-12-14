import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { REPLY_SOURCE } from "./reply-problems";

export const ALREADY_HANDLED_TYPE = "/problems/quarantine-already-handled";
export const INFECTED_TYPE = "/problems/quarantine-infected";
export const NOT_SCANNED_TYPE = "/problems/quarantine-not-scanned";

const gone = appError("not_found", { status: 404, title: "Not found" });

const PROBLEMS = {
  notFound: gone,
  quarantineNotFound: gone,
  quarantineAlreadyHandled: appError("conflict", {
    status: 409,
    type: ALREADY_HANDLED_TYPE,
    title: "Already handled",
  }),
  quarantineInfected: appError("conflict", {
    status: 409,
    type: INFECTED_TYPE,
    title: "Infected attachment",
  }),
  quarantineNotScanned: appError("conflict", {
    status: 409,
    type: NOT_SCANNED_TYPE,
    title: "Not scanned",
  }),
  quarantineForbidden: problemFixtures.forbidden,
  quarantineRateLimited: problemFixtures.rateLimited,
  quarantineTimeout: problemFixtures.timeout,
  quarantineUnavailable: problemFixtures.unavailable,
} satisfies Record<string, AppError>;

export type QuarantineProblem = keyof typeof PROBLEMS;

const WRITES: readonly QuarantineProblem[] = [
  "quarantineAlreadyHandled",
  "quarantineForbidden",
  "quarantineRateLimited",
  "quarantineTimeout",
];

export function failHeld(name: QuarantineProblem): never {
  const problem = structuredClone<AppError>(PROBLEMS[name]);
  signalFailure(problem, { url: null, method: null, source: REPLY_SOURCE });
  throw problem;
}

export function forcedWriteProblem(): QuarantineProblem | null {
  const variant = variantFor(REPLY_SOURCE);
  return WRITES.find((name) => name === variant) ?? null;
}

export function forcedReadProblem(): QuarantineProblem | null {
  const variant = variantFor(REPLY_SOURCE);
  const reads = ["quarantineNotFound", "quarantineUnavailable"] as const;
  return reads.find((name) => name === variant) ?? null;
}
// Mock only: the problems F7's reads and writes meet (F7 §8), each signalled as a live one would be, and the one a variant forces.
