import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

export const SETUP_SOURCE = "workspaces";

const setupProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "1c3e5a7b9d1f4c6e8a0b2d4f6a8c0e2b",
  }),
  forbidden: {
    ...problemFixtures.forbidden,
    detail: "Opening the setup checklist needs the Workspace admin role.",
    requiredRoles: CAPABILITY_GRANTS["settings.manage"].roles.map(
      (code) => ROLE_DISPLAY[code],
    ),
  },
  changed: appError("conflict", {
    status: 412,
    title: "Changed elsewhere",
    traceId: "2d4f6b8c0e2a4d7f9b1c3e5a7b9d1f3c",
  }),
  notSkippable: appError("validation", {
    status: 422,
    title: "Invalid input",
    traceId: "3e5a7c9d1f3b4e8a0c2d4f6b8c0e2a4d",
    fields: { skipped: ["This step can't be skipped."] },
  }),
  unavailable: problemFixtures.unavailable,
  timeout: problemFixtures.timeout,
  rateLimited: problemFixtures.rateLimited,
} satisfies Record<string, AppError>;

export type SetupProblem = keyof typeof setupProblems;

export const SKIP_VARIANTS: Readonly<Record<string, SetupProblem>> = {
  stepSkipFails: "unavailable",
  stepSkipTimeout: "timeout",
  stepSkipRateLimited: "rateLimited",
  stepSkipForbidden: "forbidden",
};

export function failSetup(name: SetupProblem): never {
  const problem = structuredClone<AppError>(setupProblems[name]);
  signalFailure(problem, { url: null, method: null, source: SETUP_SOURCE });
  throw problem;
}
// Mock only: the problems the setup read and a skip can meet (B5 §7, §8): 403, 404, 412, 422, 429, a failure, and their variants.
