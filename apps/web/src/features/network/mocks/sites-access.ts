import { type AppError, appError, signalFailure } from "@/lib/errors";
import { getMockControls } from "@/lib/mock/controls";
import { problemFixtures } from "@/lib/mock";
import { mockMember } from "@/lib/session/mocks/mock-member";
import { rolePreset } from "@/lib/session/mocks/role-presets";

import type { CellPage, WithheldAction } from "../schemas/sites-schema";

export const SITES_SOURCE = "network";

const MANAGE_ROLES = ["Workspace admin"];
const MANAGE_REASON = "Needs the Workspace admin role.";

export const sitesProblems = {
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "Someone else changed this cell.",
    traceId: "3b5d7f9a1c2e4a6c8e0b2d4f6a8c0e1d",
  }),
  unavailable: problemFixtures.unavailable,
  rateLimited: problemFixtures.rateLimited,
  notFound: appError("not_found", {
    status: 404,
    type: "/problems/not-found",
    title: "Not found",
  }),
  forbidden: {
    ...problemFixtures.forbidden,
    detail: "Field engineers reach their cells through the field app.",
    requiredRoles: [
      "Workspace admin",
      "Manager",
      "Reviewer",
      "Engineer",
      "Viewer",
    ],
  },
} satisfies Record<string, AppError>;

export function failSites(name: keyof typeof sitesProblems): never {
  const problem = structuredClone<AppError>(sitesProblems[name]);
  signalFailure(problem, { url: null, method: null, source: SITES_SOURCE });
  throw problem;
}

export function checkReader(workspaceId: string) {
  const member = mockMember(workspaceId);
  if (!member) return failSites("notFound");
  const { role } = rolePreset(getMockControls().rolePreset);
  if (!member.can("cells.read") || role === "FE") failSites("forbidden");
}

export const mayManageCells = (workspaceId: string) =>
  mockMember(workspaceId)?.can("cells.manage") ?? false;

const withheld = (action: string): WithheldAction => ({
  action,
  code: "missing_capability",
  reason: MANAGE_REASON,
  required_roles: MANAGE_ROLES,
});

export function actionsFor(
  workspaceId: string,
): Pick<CellPage, "allowed_actions" | "withheld_actions"> {
  if (mayManageCells(workspaceId)) {
    return { allowed_actions: ["import", "correct"], withheld_actions: [] };
  }
  return {
    allowed_actions: [],
    withheld_actions: [withheld("import"), withheld("correct")],
  };
}
// Mock only: J9's problems, A8 for a field engineer (J9-Q5), and Import and Correct withheld with their role without cells.manage.
