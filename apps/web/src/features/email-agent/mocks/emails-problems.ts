import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

export const EMAILS_SOURCE = "emailAgent";

const PROBLEMS = {
  notFound: appError("not_found", { status: 404, title: "Not found" }),
  forbidden: problemFixtures.forbidden,
} satisfies Record<string, AppError>;

export function failEmails(name: keyof typeof PROBLEMS): never {
  const problem = structuredClone<AppError>(PROBLEMS[name]);
  signalFailure(problem, { url: null, method: null, source: EMAILS_SOURCE });
  throw problem;
}
// Mock only: the problems the emails reads meet, signalled as live ones are: 404 for a workspace or email not theirs, and 403.
