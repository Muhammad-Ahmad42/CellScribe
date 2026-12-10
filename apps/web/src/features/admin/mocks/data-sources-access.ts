import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { Source, SourcePage } from "../schemas/data-sources-schema";

export const SOURCES_SOURCE = "admin";

const MANAGE_REASON = "Managing data sources needs the Workspace admin role.";

export const sourcesProblems = {
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "Changed elsewhere",
    traceId: "1f3a5c7e9b2d4f6a8c0e2b4d6f8a0c1e",
  }),
  testRunning: appError("conflict", {
    status: 409,
    type: "/problems/test-running",
    title: "A test is running",
    traceId: "2a4c6e8b0d3f5a7c9e1b3d5f7a9c1e2b",
  }),
  unavailable: problemFixtures.unavailable,
  rateLimited: problemFixtures.rateLimited,
  forbidden: {
    ...problemFixtures.forbidden,
    detail: MANAGE_REASON,
    requiredRoles: ["Workspace admin"],
  },
} satisfies Record<string, AppError>;

export function failSources(name: keyof typeof sourcesProblems): never {
  const problem = structuredClone<AppError>(sourcesProblems[name]);
  signalFailure(problem, { url: null, method: null, source: SOURCES_SOURCE });
  throw problem;
}

function withheldFor(source: Source): Source {
  const withheld = source.allowed_actions.map((action) => ({
    action,
    code: "missing_capability" as const,
    reason: MANAGE_REASON,
    required_roles: ["Workspace admin"],
  }));
  return { ...source, allowed_actions: [], withheld_actions: withheld };
}

export function asCaller(workspaceId: string, page: SourcePage): SourcePage {
  const member = mockMember(workspaceId);
  if (member?.can("sources.manage")) return page;
  return { ...page, data: page.data.map(withheldFor) };
}

export function mayManage(workspaceId: string): boolean {
  return mockMember(workspaceId)?.can("sources.manage") ?? false;
}
// Mock only: J7's problems (412, 409, 5xx, 429) and the caller's actions, withheld with their roles without sources.manage.
