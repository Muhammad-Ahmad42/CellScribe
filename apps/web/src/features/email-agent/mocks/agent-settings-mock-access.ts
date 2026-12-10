import type { components } from "@cellscribe/contracts";

import { problemFixtures } from "@/lib/mock";
import { mockMember } from "@/lib/session/mocks/mock-member";

import { agentSettingsProblems } from "./agent-settings-problems";

type Capability = components["schemas"]["Capability"];
type WithheldAction = components["schemas"]["WithheldAction"];

const REASONS: Readonly<Record<string, string>> = {
  "agent_settings.manage": "Workspace admins change these settings.",
  "approvers.manage": "Workspace admins name the approvers.",
};

export interface MockAccess {
  allowed_actions: "edit"[];
  withheld_actions: WithheldAction[];
}

export function readableOrFail(workspaceId: string): void {
  const member = mockMember(workspaceId);
  if (member?.can("agent_settings.read")) return;
  throw structuredClone(problemFixtures.forbidden);
}

export function accessFor(
  workspaceId: string,
  capability: Capability,
  action = "edit",
): MockAccess {
  if (mockMember(workspaceId)?.can(capability)) {
    return { allowed_actions: ["edit"], withheld_actions: [] };
  }
  const withheld: WithheldAction = {
    action,
    code: "missing_capability",
    reason: REASONS[capability] ?? "Workspace admins change these settings.",
    required_roles: ["Workspace admin"],
  };
  return { allowed_actions: [], withheld_actions: [withheld] };
}

export function writableOrFail(workspaceId: string, capability: Capability) {
  const member = mockMember(workspaceId);
  if (member?.can(capability)) return member;
  throw structuredClone(agentSettingsProblems.forbidden);
}

export const etagOf = (version: number) => `"${version}"`;
// Mock only: who may read and change J10's parts, the withheld reason with the role that would allow it, and the ETag of a version.
