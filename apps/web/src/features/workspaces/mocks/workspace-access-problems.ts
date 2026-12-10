import {
  type AppError,
  appError,
  MFA_REQUIRED,
  signalFailure,
} from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

export const ACCESS_SOURCE = "workspaces";

const LAST_ADMIN =
  "Every workspace keeps a workspace admin. Make someone else its admin first.";

export const accessProblems = {
  membershipExists: appError("conflict", {
    status: 409,
    type: "/problems/membership-exists",
    title: "Already a member",
    traceId: "5a7c9e1b3d5f4a6c8e0b2d4f6a8c0e1d",
    fields: { user_id: ["Already has a role in this workspace."] },
  }),
  lastWorkspaceAdmin: appError("conflict", {
    status: 409,
    type: "/problems/last-workspace-admin",
    title: "Last workspace admin",
    detail: LAST_ADMIN,
    traceId: "6b8d0f2a4c6e4b7d9f1a3c5e7b9d1f2a",
  }),
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "Changed elsewhere",
    traceId: "7c9e1a3b5d7f4c8e0a2b4d6f8a0c2e3b",
  }),
  roleNotOffered: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "Invalid input",
    traceId: "8d0f2b4c6e8a4d9f1b3c5e7a9b1d3f4c",
    fields: { role: ["Not offered."] },
  }),
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "9e1a3c5d7f9b4e0a2c4d6f8b0c2e4a5d",
  }),
  forbidden: {
    ...problemFixtures.forbidden,
    detail: "Changing workspace roles needs the Organisation admin role.",
    requiredRoles: ["Organisation admin"],
  },
  mfaRequired: appError("permission", {
    status: 403,
    type: MFA_REQUIRED,
    title: "A fresh two-step check is needed",
    traceId: "0f2b4d6e8a1c4f3b5d7e9a1c3e5b7d9f",
    requiredRoles: [],
  }),
  unavailable: problemFixtures.unavailable,
  timeout: problemFixtures.timeout,
  rateLimited: problemFixtures.rateLimited,
} satisfies Record<string, AppError>;

export type AccessProblem = keyof typeof accessProblems;

export function failAccess(name: AccessProblem): never {
  const problem = structuredClone<AppError>(accessProblems[name]);
  signalFailure(problem, { url: null, method: null, source: ACCESS_SOURCE });
  throw problem;
}
// Mock only: the problems I2's reads and writes meet (I2 §6, §8): 409 for an existing role or the last admin, 412, 422, 404, 403, 429, 5xx.
