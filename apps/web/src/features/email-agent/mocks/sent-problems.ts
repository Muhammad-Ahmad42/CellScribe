import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

export const SENT_SOURCE = "emailAgent";

const PROBLEMS = {
  notFound: appError("not_found", { status: 404, title: "Not found" }),
  forbidden: problemFixtures.forbidden,
  sentExportFails: problemFixtures.timeout,
  sentExportRateLimited: problemFixtures.rateLimited,
  sentExportTooLarge: appError("validation", {
    status: 422,
    type: "/problems/export-too-large",
    title: "Too large to export",
    traceId: "5c7e9b1d3f2a4a6c8e0b2d4f6a8c0e1b",
  }),
} satisfies Record<string, AppError>;

export const SENT_VARIANTS: readonly string[] = [
  "sentExportFails",
  "sentExportRateLimited",
  "sentExportTooLarge",
];

export function failSent(name: keyof typeof PROBLEMS): never {
  const problem = structuredClone<AppError>(PROBLEMS[name]);
  signalFailure(problem, { url: null, method: null, source: SENT_SOURCE });
  throw problem;
}

export function failExportByVariant() {
  const variant = variantFor(SENT_SOURCE);
  const forced = SENT_VARIANTS.find((name) => name === variant);
  if (forced) failSent(forced as keyof typeof PROBLEMS);
}
// Mock only: the problems F6's reads and export meet, signalled as live ones are, and the export failure a variant forces.
