import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { WithheldAction } from "../schemas/schedules-schema";
import {
  SCHEDULES_SOURCE,
  SCHEDULES_WRITE_FAILURES,
} from "./schedules-variants";

const MANAGE_REASON = "Workspace admins change schedules and alert rules.";
const ROLES = ["Workspace admin"];

export const schedulesProblems = {
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "Changed elsewhere",
    traceId: "3b5d7f9a1c2e4a6c8e0b2d4f6a8c0e2b",
  }),
  alertRuleExists: appError("conflict", {
    status: 409,
    type: "/problems/alert-rule-exists",
    title: "A rule for this group, KPI and condition already exists",
    traceId: "4c6e8a0b2d4f6a8c0e2b4d6f8a0c2e4b",
  }),
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "5d7f9b1c3e5a7c9e1b3d5f7a9c1e3b5d",
  }),
  forbidden: {
    ...problemFixtures.forbidden,
    detail: MANAGE_REASON,
    requiredRoles: ROLES,
  },
  unavailable: problemFixtures.unavailable,
  timeout: problemFixtures.timeout,
  rateLimited: problemFixtures.rateLimited,
} satisfies Record<string, AppError>;

export function failSchedules(name: keyof typeof schedulesProblems): never {
  const problem = structuredClone<AppError>(schedulesProblems[name]);
  signalFailure(problem, { url: null, method: null, source: SCHEDULES_SOURCE });
  throw problem;
}

export function mayManage(workspaceId: string): boolean {
  return mockMember(workspaceId)?.can("schedules.manage") ?? false;
}

export function checkWrite(workspaceId: string) {
  const variant = variantFor(SCHEDULES_SOURCE);
  const found = Object.entries(SCHEDULES_WRITE_FAILURES).find(
    ([key]) => key === variant,
  );
  if (found) failSchedules(found[1]);
  if (!mayManage(workspaceId)) failSchedules("forbidden");
}

const withheldOf = (action: string): WithheldAction => ({
  action,
  code: "missing_capability",
  reason: MANAGE_REASON,
  required_roles: ROLES,
});

type Item = {
  allowed_actions: ("edit" | "pause" | "resume")[];
  withheld_actions: WithheldAction[];
};

type Page<T extends Item> = { data: T[]; withheld_actions: WithheldAction[] };

export function asCaller<T extends Item, P extends Page<T>>(
  workspaceId: string,
  page: P,
): P {
  if (mayManage(workspaceId)) return page;
  const data = page.data.map((item) => ({
    ...item,
    allowed_actions: [],
    withheld_actions: item.allowed_actions.map(withheldOf),
  }));
  return { ...page, data, withheld_actions: [withheldOf("create")] };
}
// Mock only: J12's write problems, and the caller's actions withheld with their roles without schedules.manage.
